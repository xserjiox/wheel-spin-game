import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  ParticipantRole,
  Prisma,
  ProposalStatus,
  RoomStatus,
  SelectionMode,
} from "@prisma/client";
import { hash as hashPassword, verify as verifyPassword } from "@node-rs/argon2";
import { randomInt } from "node:crypto";
import {
  DEFAULT_OPTIONS,
  HISTORY_LIMIT,
  MAX_OPTIONS,
  MAX_PARTICIPANTS,
  MAX_PENDING_PROPOSALS,
  ROOM_TTL_MS,
} from "../../../shared/config/room.config";
import { PrismaService } from "../../../shared/database/prisma.service";
import { SessionService } from "../../../shared/security/session.service";
import type {
  CreateRoomInput,
  JoinRoomInput,
  PublicRoomState,
} from "../contracts/room.contracts";
import {
  assignAvailableName,
  cleanDisplayName,
  normalizeDisplayName,
} from "../domain/name-policy";
import {
  cleanOptionLabel,
  optionLabelKey,
  uniqueOptionLabels,
} from "../domain/option-labels";
import { type RoomSource, roomSourceFor } from "../domain/room-source";
import { starterOptionsHash } from "../domain/starting-wheel-experiment";
import {
  addOptionWithEqualChance,
  averageChance,
  calculateFinalRotation,
  equalChanceWeight,
  type WeightedOption,
  normalizeChanceWeights,
  redistributeChanceWeights,
  scaleSetAsideWeights,
  selectWeightedIndex,
} from "../domain/wheel-engine";

const sessionParticipantSelect = {
  id: true,
  roomId: true,
  displayName: true,
  role: true,
} satisfies Prisma.ParticipantSelect;

type SessionParticipant = Prisma.ParticipantGetPayload<{
  select: typeof sessionParticipantSelect;
}>;

const roomStateSelect = {
  code: true,
  title: true,
  selectionMode: true,
  spinDurationMs: true,
  status: true,
  version: true,
  activeSpinId: true,
  passwordHash: true,
  expiresAt: true,
  options: { orderBy: { position: "asc" as const } },
  proposals: {
    where: { status: ProposalStatus.PENDING },
    orderBy: { createdAt: "asc" as const },
    select: {
      id: true,
      participantId: true,
      label: true,
      createdAt: true,
    },
  },
  spins: {
    orderBy: [{ createdAt: "desc" as const }, { id: "desc" as const }],
    take: HISTORY_LIMIT + 1,
    select: {
      id: true,
      winnerLabel: true,
      createdAt: true,
    },
  },
  participants: {
    orderBy: { connectedAt: "asc" as const },
    select: { id: true, displayName: true, role: true, canSpin: true },
  },
} satisfies Prisma.RoomSelect;

const activeSpinSelect = {
  id: true,
  optionsSnapshot: true,
  winnerIndex: true,
  winnerLabel: true,
  startedAt: true,
  durationMs: true,
  finalRotation: true,
} satisfies Prisma.SpinSelect;

type RoomStateRecord = Prisma.RoomGetPayload<{ select: typeof roomStateSelect }>;
type ActiveSpinRecord = Prisma.SpinGetPayload<{ select: typeof activeSpinSelect }>;

@Injectable()
export class RoomsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionService,
  ) {}

  // previousPasses: room passes the browser already holds, used only to pick the source.
  async create(
    input: CreateRoomInput,
    previousPasses: string[] = [],
  ): Promise<{
    code: string;
    token: string;
    state: PublicRoomState;
    source: RoomSource;
  }> {
    const session = this.sessions.create();
    const passwordHash = input.password ? await hashPassword(input.password) : null;
    const options = input.options ?? input.starterWheels?.standard ?? DEFAULT_OPTIONS;
    const source = await this.roomSource(input.origin === "guest_cta", previousPasses);
    const expiresAt = new Date(Date.now() + ROOM_TTL_MS);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const code = this.generateCode();
      try {
        const room = await this.prisma.room.create({
          data: {
            code,
            title: input.title,
            passwordHash,
            selectionMode: input.selectionMode,
            source,
            locale: input.locale ?? null,
            starterOptionsHash: starterOptionsHash(options),
            expiresAt,
            participants: {
              create: {
                // The host's name is cleaned like a guest's, so "Al   ex" shows as "Al ex".
                displayName: cleanDisplayName(input.hostName),
                normalizedName: normalizeDisplayName(input.hostName),
                role: ParticipantRole.HOST,
                sessionHash: session.hash,
              },
            },
            options: {
              create: options.map((label, position) => ({ label, position })),
            },
          },
          include: { participants: { select: sessionParticipantSelect } },
        });
        const host = room.participants[0];
        return {
          code,
          token: session.token,
          state: await this.getState(code, host),
          source,
        };
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2002"
        ) {
          continue;
        }
        throw error;
      }
    }
    throw new BadRequestException("Не удалось создать код комнаты");
  }

  private async roomSource(
    fromGuestCta: boolean,
    previousPasses: string[],
  ): Promise<RoomSource> {
    if (fromGuestCta || previousPasses.length === 0) {
      return roomSourceFor({
        fromGuestCta,
        passCount: previousPasses.length,
        knownRoles: [],
      });
    }
    const participants = await this.prisma.participant.findMany({
      where: {
        sessionHash: { in: previousPasses.map((token) => this.sessions.hash(token)) },
      },
      select: { role: true },
    });
    return roomSourceFor({
      fromGuestCta,
      passCount: previousPasses.length,
      knownRoles: participants.map(({ role }) => role),
    });
  }

  // Codes are matched exactly first. A code typed in another case still finds its room,
  // as long as exactly one room matches; older codes mix upper and lower case.
  async resolveCode(code: string): Promise<string> {
    const exact = await this.prisma.room.findUnique({
      where: { code },
      select: { code: true },
    });
    if (exact) return exact.code;
    const matches = await this.prisma.room.findMany({
      where: { code: { equals: code, mode: "insensitive" } },
      select: { code: true },
      take: 2,
    });
    return matches.length === 1 ? matches[0].code : code;
  }

  async meta(rawCode: string): Promise<{
    code: string;
    title: string;
    requiresPassword: boolean;
  }> {
    const { locale: _locale, ...meta } = await this.linkPreview(rawCode);
    return meta;
  }

  // Meta plus the host's language, which only the link preview for messengers needs.
  async linkPreview(rawCode: string): Promise<{
    code: string;
    title: string;
    requiresPassword: boolean;
    locale: string | null;
  }> {
    const code = await this.resolveCode(rawCode);
    const room = await this.prisma.room.findUnique({
      where: { code },
      select: {
        code: true,
        title: true,
        passwordHash: true,
        expiresAt: true,
        status: true,
        locale: true,
      },
    });
    if (!room || room.status === RoomStatus.CLOSED || room.expiresAt <= new Date()) {
      throw new NotFoundException("Комната не найдена или уже закрыта");
    }
    return {
      code: room.code,
      title: room.title,
      requiresPassword: Boolean(room.passwordHash),
      locale: room.locale,
    };
  }

  async join(
    code: string,
    input: JoinRoomInput,
  ): Promise<{ token: string; state: PublicRoomState }> {
    const room = await this.prisma.room.findUnique({
      where: { code },
      select: {
        id: true,
        passwordHash: true,
        status: true,
        expiresAt: true,
      },
    });
    if (!this.isRoomActive(room)) {
      throw new NotFoundException("Комната не найдена или уже закрыта");
    }
    if (
      room.passwordHash &&
      !(await verifyPassword(room.passwordHash, input.password))
    ) {
      throw new ForbiddenException("Неверный пароль");
    }

    const session = this.sessions.create();
    const participant = await this.prisma.$transaction(async (tx) => {
      await this.lockRoom(tx, room.id);
      const currentRoom = await tx.room.findUnique({
        where: { id: room.id },
        select: { status: true, expiresAt: true },
      });
      if (!this.isRoomActive(currentRoom)) {
        throw new NotFoundException("Комната не найдена или уже закрыта");
      }

      const participants = await tx.participant.findMany({
        where: { roomId: room.id },
        select: { normalizedName: true },
      });
      if (participants.length >= MAX_PARTICIPANTS) {
        throw new BadRequestException("В комнате уже максимальное число участников");
      }
      const displayName = assignAvailableName(
        input.name,
        participants.map((current) => current.normalizedName),
      );
      const created = await tx.participant.create({
        data: {
          roomId: room.id,
          displayName,
          normalizedName: normalizeDisplayName(displayName),
          role: ParticipantRole.GUEST,
          sessionHash: session.hash,
        },
        select: sessionParticipantSelect,
      });
      await tx.room.update({
        where: { id: room.id },
        data: this.activityData(),
      });
      return created;
    });
    return { token: session.token, state: await this.getState(code, participant) };
  }

  async authenticate(code: string, token: string | null): Promise<SessionParticipant> {
    if (!token) throw new ForbiddenException("Сначала войдите в комнату");
    const participant = await this.prisma.participant.findFirst({
      where: {
        sessionHash: this.sessions.hash(token),
        room: { code, expiresAt: { gt: new Date() }, status: { not: "CLOSED" } },
      },
      select: sessionParticipantSelect,
    });
    if (!participant) throw new ForbiddenException("Сессия комнаты недействительна");
    await this.prisma.participant.update({
      where: { id: participant.id },
      data: { lastSeenAt: new Date() },
    });
    return participant;
  }

  async exportOwnData(participant: SessionParticipant) {
    const record = await this.prisma.participant.findUnique({
      where: { id: participant.id },
      select: {
        id: true,
        displayName: true,
        role: true,
        canSpin: true,
        connectedAt: true,
        lastSeenAt: true,
        room: {
          select: {
            code: true,
            title: true,
            createdAt: true,
            expiresAt: true,
          },
        },
        proposals: {
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            label: true,
            status: true,
            createdAt: true,
            reviewedAt: true,
          },
        },
      },
    });
    if (!record) {
      throw new NotFoundException("PARTICIPANT_NOT_FOUND");
    }

    return {
      exportedAt: new Date().toISOString(),
      room: {
        code: record.room.code,
        title: record.room.title,
        createdAt: record.room.createdAt.toISOString(),
        expiresAt: record.room.expiresAt.toISOString(),
      },
      participant: {
        id: record.id,
        displayName: record.displayName,
        role: record.role,
        canSpin: record.canSpin,
        connectedAt: record.connectedAt.toISOString(),
        lastSeenAt: record.lastSeenAt.toISOString(),
      },
      proposals: record.proposals.map((proposal) => ({
        id: proposal.id,
        label: proposal.label,
        status: proposal.status,
        createdAt: proposal.createdAt.toISOString(),
        reviewedAt: proposal.reviewedAt?.toISOString() ?? null,
      })),
    };
  }

  async deleteOwnData(participant: SessionParticipant): Promise<void> {
    if (participant.role === ParticipantRole.HOST) {
      throw new BadRequestException("HOST_MUST_DELETE_ROOM");
    }

    await this.prisma.$transaction([
      this.prisma.participant.delete({ where: { id: participant.id } }),
      this.prisma.room.update({
        where: { id: participant.roomId },
        data: { version: { increment: 1 } },
      }),
    ]);
  }

  async deleteRoom(participant: SessionParticipant): Promise<void> {
    this.assertHost(participant);
    await this.prisma.room.delete({ where: { id: participant.roomId } });
  }

  async getState(
    code: string,
    participant: SessionParticipant,
    onlineParticipantIds: ReadonlySet<string> = new Set(),
  ): Promise<PublicRoomState> {
    const states = await this.getStates(code, [participant], onlineParticipantIds);
    const state = states.get(participant.id);
    if (!state) throw new ForbiddenException("Сессия комнаты недействительна");
    return state;
  }

  async getStates(
    code: string,
    participants: readonly SessionParticipant[],
    onlineParticipantIds: ReadonlySet<string> = new Set(),
  ): Promise<Map<string, PublicRoomState>> {
    await this.finalizeSpinIfNeeded(code);
    const room = await this.prisma.room.findUnique({
      where: { code },
      select: roomStateSelect,
    });
    if (!this.isRoomActive(room)) {
      throw new NotFoundException("Комната не найдена или уже закрыта");
    }

    const activeRecord =
      room.status === RoomStatus.SPINNING && room.activeSpinId
        ? await this.prisma.spin.findUnique({
            where: { id: room.activeSpinId },
            select: activeSpinSelect,
          })
        : null;

    const states = new Map<string, PublicRoomState>();
    participants.forEach((participant) => {
      const currentParticipant = room.participants.find(
        (roomParticipant) => roomParticipant.id === participant.id,
      );
      if (!currentParticipant) return;
      states.set(
        participant.id,
        this.buildState(room, activeRecord, participant, onlineParticipantIds),
      );
    });
    return states;
  }

  private buildState(
    room: RoomStateRecord,
    activeRecord: ActiveSpinRecord | null,
    participant: SessionParticipant,
    onlineParticipantIds: ReadonlySet<string>,
  ): PublicRoomState {
    const currentParticipant = room.participants.find(
      (roomParticipant) => roomParticipant.id === participant.id,
    );
    return {
      code: room.code,
      title: room.title,
      status: room.status,
      version: room.version,
      role: participant.role,
      canSpin:
        participant.role === ParticipantRole.HOST ||
        Boolean(currentParticipant?.canSpin),
      selectionMode: room.selectionMode,
      spinDurationMs: room.spinDurationMs,
      displayName: participant.displayName,
      participantCount: room.participants.length,
      participants: room.participants.map((roomParticipant) => ({
        ...roomParticipant,
        canSpin:
          roomParticipant.role === ParticipantRole.HOST || roomParticipant.canSpin,
        online: onlineParticipantIds.has(roomParticipant.id),
      })),
      options: room.options.map(
        ({ id, label, weight, position, excludedAt, chanceLocked }) => ({
          id,
          label,
          weight: Number(weight),
          position,
          excluded: Boolean(excludedAt),
          chanceLocked,
        }),
      ),
      proposals:
        participant.role === ParticipantRole.HOST
          ? room.proposals.map(({ id, label, createdAt }) => ({
              id,
              label,
              createdAt: createdAt.toISOString(),
            }))
          : [],
      myProposals:
        participant.role === ParticipantRole.GUEST
          ? room.proposals
              .filter((proposal) => proposal.participantId === participant.id)
              .map(({ id, label, createdAt }) => ({
                id,
                label,
                createdAt: createdAt.toISOString(),
              }))
          : [],
      history: room.spins
        .filter((spin) => spin.id !== room.activeSpinId)
        .slice(0, HISTORY_LIMIT)
        .map((spin) => ({
          id: spin.id,
          winnerLabel: spin.winnerLabel,
          createdAt: spin.createdAt.toISOString(),
        })),
      activeSpin: activeRecord
        ? {
            id: activeRecord.id,
            optionsSnapshot: activeRecord.optionsSnapshot as PublicRoomState["options"],
            winnerIndex: activeRecord.winnerIndex,
            winnerLabel: activeRecord.winnerLabel,
            startedAt: activeRecord.startedAt.toISOString(),
            durationMs: activeRecord.durationMs,
            finalRotation: activeRecord.finalRotation,
          }
        : null,
      hasPassword: Boolean(room.passwordHash),
      expiresAt: room.expiresAt.toISOString(),
    };
  }

  async updateTitle(
    code: string,
    participant: SessionParticipant,
    title: string,
  ): Promise<void> {
    this.assertHost(participant);
    await this.assertEditable(participant.roomId);
    await this.prisma.$transaction(async (tx) => {
      await this.lockRoom(tx, participant.roomId, RoomStatus.LOBBY);
      await tx.room.update({
        where: { id: participant.roomId },
        data: { title, version: { increment: 1 }, ...this.activityData() },
      });
    });
  }

  async updatePassword(
    participant: SessionParticipant,
    password: string,
  ): Promise<void> {
    this.assertHost(participant);
    await this.assertEditable(participant.roomId);
    const passwordHash = password ? await hashPassword(password) : null;
    await this.prisma.$transaction(async (tx) => {
      await this.lockRoom(tx, participant.roomId, RoomStatus.LOBBY);
      await tx.room.update({
        where: { id: participant.roomId },
        data: {
          passwordHash,
          version: { increment: 1 },
          ...this.activityData(),
        },
      });
    });
  }

  async updateSelectionMode(
    participant: SessionParticipant,
    selectionMode: SelectionMode,
  ): Promise<void> {
    this.assertHost(participant);
    await this.assertEditable(participant.roomId);
    await this.prisma.$transaction(async (tx) => {
      await this.lockRoom(tx, participant.roomId, RoomStatus.LOBBY);
      const room = await tx.room.findUniqueOrThrow({
        where: { id: participant.roomId },
        select: { selectionMode: true },
      });
      if (room.selectionMode === selectionMode) return;
      const released = await tx.option.updateMany({
        where: { roomId: participant.roomId, excludedAt: { not: null } },
        data: { excludedAt: null },
      });
      // Like a new round: released slots come back on the same scale as the others,
      // so the drawn chance matches the one the wheel shows.
      if (released.count > 0) {
        await this.normalizeOptionChances(tx, participant.roomId);
      }
      await tx.room.update({
        where: { id: participant.roomId },
        data: {
          selectionMode,
          version: { increment: 1 },
          ...this.activityData(),
        },
      });
    });
  }

  async updateSpinDuration(
    participant: SessionParticipant,
    spinDurationMs: number,
  ): Promise<void> {
    this.assertHost(participant);
    await this.assertRoomActive(participant.roomId);
    await this.prisma.$transaction(async (tx) => {
      await this.lockRoom(tx, participant.roomId);
      await tx.room.update({
        where: { id: participant.roomId },
        data: { spinDurationMs, version: { increment: 1 }, ...this.activityData() },
      });
    });
  }

  async restoreOption(
    participant: SessionParticipant,
    optionId: string,
  ): Promise<void> {
    this.assertHost(participant);
    await this.assertEditable(participant.roomId);
    await this.prisma.$transaction(async (tx) => {
      await this.lockRoom(tx, participant.roomId, RoomStatus.LOBBY);
      const restored = await tx.option.updateMany({
        where: {
          id: optionId,
          roomId: participant.roomId,
          excludedAt: { not: null },
        },
        data: { excludedAt: null },
      });
      if (restored.count !== 1) {
        throw new NotFoundException("OPTION_NOT_FOUND");
      }
      await this.normalizeOptionChances(tx, participant.roomId);
      await tx.room.update({
        where: { id: participant.roomId },
        data: { version: { increment: 1 }, ...this.activityData() },
      });
    });
  }

  async resetRound(participant: SessionParticipant): Promise<void> {
    this.assertHost(participant);
    await this.assertEditable(participant.roomId);
    await this.prisma.$transaction(async (tx) => {
      await this.lockRoom(tx, participant.roomId, RoomStatus.LOBBY);
      await tx.option.updateMany({
        where: { roomId: participant.roomId, excludedAt: { not: null } },
        data: { excludedAt: null },
      });
      await this.normalizeOptionChances(tx, participant.roomId);
      await tx.room.update({
        where: { id: participant.roomId },
        data: { version: { increment: 1 }, ...this.activityData() },
      });
    });
  }

  async addOption(participant: SessionParticipant, rawLabel: string): Promise<void> {
    this.assertHost(participant);
    const label = cleanOptionLabel(rawLabel);
    await this.assertEditable(participant.roomId);
    await this.prisma.$transaction(async (tx) => {
      await this.lockRoom(tx, participant.roomId, RoomStatus.LOBBY);
      const count = await tx.option.count({ where: { roomId: participant.roomId } });
      if (count >= MAX_OPTIONS) throw new BadRequestException("Достигнут лимит слотов");
      await this.assertNewOptionLabel(tx, participant.roomId, label);
      const option = await tx.option.create({
        data: { roomId: participant.roomId, label, position: count },
        select: { id: true },
      });
      await this.giveNewOptionEqualChance(tx, participant.roomId, option.id);
      await tx.room.update({
        where: { id: participant.roomId },
        data: { version: { increment: 1 }, ...this.activityData() },
      });
    });
  }

  // Swaps the whole wheel in one transaction so a pasted list never hits per-option rate limits.
  async replaceOptions(
    participant: SessionParticipant,
    labels: string[],
  ): Promise<void> {
    this.assertHost(participant);
    const uniqueLabels = uniqueOptionLabels(labels);
    if (uniqueLabels.length < 2) {
      throw new BadRequestException("Добавьте хотя бы два слота");
    }
    if (uniqueLabels.length > MAX_OPTIONS) {
      throw new BadRequestException("Достигнут лимит слотов");
    }
    await this.assertEditable(participant.roomId);
    await this.prisma.$transaction(async (tx) => {
      await this.lockRoom(tx, participant.roomId, RoomStatus.LOBBY);
      await tx.option.deleteMany({ where: { roomId: participant.roomId } });
      await tx.option.createMany({
        data: uniqueLabels.map((label, position) => ({
          roomId: participant.roomId,
          label,
          position,
        })),
      });
      await tx.room.update({
        where: { id: participant.roomId },
        data: { version: { increment: 1 }, ...this.activityData() },
      });
    });
  }

  // A chance the host sets by hand locks the slot, so later edits of other slots take
  // their share from the slots nobody has set yet.
  async updateOptionChance(
    participant: SessionParticipant,
    optionId: string,
    chance: number,
  ): Promise<void> {
    await this.setOptionChance(participant, optionId, () => chance, true);
  }

  // Puts one slot back to the average share and removes its lock.
  async resetOptionChance(
    participant: SessionParticipant,
    optionId: string,
  ): Promise<void> {
    await this.setOptionChance(
      participant,
      optionId,
      (activeCount) => averageChance(activeCount),
      false,
    );
  }

  // Removes the lock only: the slot keeps its chance until another edit moves it.
  async unlockOptionChance(
    participant: SessionParticipant,
    optionId: string,
  ): Promise<void> {
    this.assertHost(participant);
    await this.assertEditable(participant.roomId);
    await this.prisma.$transaction(async (tx) => {
      await this.lockRoom(tx, participant.roomId, RoomStatus.LOBBY);
      const unlocked = await tx.option.updateMany({
        where: { id: optionId, roomId: participant.roomId },
        data: { chanceLocked: false },
      });
      if (unlocked.count !== 1) throw new NotFoundException("Слот не найден");
      await tx.room.update({
        where: { id: participant.roomId },
        data: { version: { increment: 1 }, ...this.activityData() },
      });
    });
  }

  private async setOptionChance(
    participant: SessionParticipant,
    optionId: string,
    chanceFor: (activeCount: number) => number,
    lock: boolean,
  ): Promise<void> {
    this.assertHost(participant);
    await this.assertEditable(participant.roomId);
    await this.prisma.$transaction(async (tx) => {
      await this.lockRoom(tx, participant.roomId, RoomStatus.LOBBY);
      const options = await tx.option.findMany({
        where: { roomId: participant.roomId, excludedAt: null },
        orderBy: { position: "asc" },
        select: { id: true, weight: true, chanceLocked: true },
      });
      const target = options.find((option) => option.id === optionId);
      if (!target) {
        throw new NotFoundException("Слот не найден");
      }

      const before = options.map((option) => ({
        id: option.id,
        weight: Number(option.weight),
      }));
      const lockedIds = new Set(
        options
          .filter((option) => option.chanceLocked && option.id !== optionId)
          .map((option) => option.id),
      );
      // A lone slot has nothing to share with: a typed chance is refused as before,
      // and a reset only removes the lock.
      if (options.length < 2 && lock) {
        throw new BadRequestException("CHANCE_OUT_OF_RANGE");
      }
      if (options.length >= 2) {
        let distribution: WeightedOption[];
        try {
          distribution = redistributeChanceWeights(
            before,
            optionId,
            chanceFor(options.length),
            lockedIds,
          );
        } catch (error) {
          if (error instanceof RangeError) {
            throw new BadRequestException("CHANCE_OUT_OF_RANGE");
          }
          throw error;
        }

        await this.saveOptionWeights(tx, distribution);
        // Set-aside slots keep their share of the whole wheel, whichever slot was edited.
        await this.rescaleSetAsideWeights(tx, participant.roomId, before, distribution);
      }
      if (Boolean(target.chanceLocked) !== lock) {
        await tx.option.update({
          where: { id: optionId },
          data: { chanceLocked: lock },
        });
      }
      await tx.room.update({
        where: { id: participant.roomId },
        data: { version: { increment: 1 }, ...this.activityData() },
      });
    });
  }

  // Gives every slot, including ones set aside in no-repeat mode, the same chance.
  async equalizeOptionChances(participant: SessionParticipant): Promise<void> {
    this.assertHost(participant);
    await this.assertEditable(participant.roomId);
    await this.prisma.$transaction(async (tx) => {
      await this.lockRoom(tx, participant.roomId, RoomStatus.LOBBY);
      const count = await tx.option.count({ where: { roomId: participant.roomId } });
      await tx.option.updateMany({
        where: { roomId: participant.roomId },
        data: { weight: equalChanceWeight(count), chanceLocked: false },
      });
      await tx.room.update({
        where: { id: participant.roomId },
        data: { version: { increment: 1 }, ...this.activityData() },
      });
    });
  }

  async removeOption(participant: SessionParticipant, optionId: string): Promise<void> {
    this.assertHost(participant);
    await this.assertEditable(participant.roomId);
    await this.prisma.$transaction(async (tx) => {
      await this.lockRoom(tx, participant.roomId, RoomStatus.LOBBY);
      const option = await tx.option.findFirst({
        where: { id: optionId, roomId: participant.roomId },
      });
      if (!option) throw new NotFoundException("Слот не найден");
      await tx.option.delete({ where: { id: optionId } });
      const following = await tx.option.findMany({
        where: { roomId: participant.roomId, position: { gt: option.position } },
        orderBy: { position: "asc" },
      });
      for (const current of following) {
        await tx.option.update({
          where: { id: current.id },
          data: { position: current.position - 1 },
        });
      }
      // The remaining chances add up to 100 again, in the same proportions.
      await this.normalizeOptionChances(tx, participant.roomId);
      await tx.room.update({
        where: { id: participant.roomId },
        data: { version: { increment: 1 }, ...this.activityData() },
      });
    });
  }

  async createProposal(participant: SessionParticipant, label: string): Promise<void> {
    if (participant.role === ParticipantRole.HOST) {
      throw new BadRequestException("Host может добавить слот напрямую");
    }
    await this.assertAcceptingProposals(participant.roomId);
    await this.prisma.$transaction(async (tx) => {
      await this.lockRoom(tx, participant.roomId);
      await this.lockParticipant(tx, participant.id);
      const pending = await tx.proposal.count({
        where: {
          participantId: participant.id,
          status: ProposalStatus.PENDING,
        },
      });
      if (pending >= MAX_PENDING_PROPOSALS) {
        throw new BadRequestException("У вас уже 10 предложений на рассмотрении");
      }
      // The host could never accept a copy of a slot, so the guest learns about it right away.
      await this.assertNewOptionLabel(tx, participant.roomId, label);
      await this.assertNewOwnProposalLabel(tx, participant, label);
      await tx.proposal.create({
        data: { roomId: participant.roomId, participantId: participant.id, label },
      });
      await tx.room.update({
        where: { id: participant.roomId },
        data: { version: { increment: 1 }, ...this.activityData() },
      });
    });
  }

  async updateOwnProposal(
    participant: SessionParticipant,
    proposalId: string,
    label: string,
  ): Promise<void> {
    await this.assertAcceptingProposals(participant.roomId);
    await this.prisma.$transaction(async (tx) => {
      await this.lockRoom(tx, participant.roomId);
      await this.assertNewOptionLabel(tx, participant.roomId, label);
      await this.assertNewOwnProposalLabel(tx, participant, label, proposalId);
      const result = await tx.proposal.updateMany({
        where: {
          id: proposalId,
          roomId: participant.roomId,
          participantId: participant.id,
          status: ProposalStatus.PENDING,
        },
        data: { label },
      });
      if (result.count !== 1) {
        throw new BadRequestException("PROPOSAL_NOT_PENDING");
      }
      await tx.room.update({
        where: { id: participant.roomId },
        data: { version: { increment: 1 }, ...this.activityData() },
      });
    });
  }

  async removeOwnProposal(
    participant: SessionParticipant,
    proposalId: string,
  ): Promise<void> {
    await this.assertAcceptingProposals(participant.roomId);
    await this.prisma.$transaction(async (tx) => {
      await this.lockRoom(tx, participant.roomId);
      const result = await tx.proposal.deleteMany({
        where: {
          id: proposalId,
          roomId: participant.roomId,
          participantId: participant.id,
          status: ProposalStatus.PENDING,
        },
      });
      if (result.count !== 1) {
        throw new BadRequestException("PROPOSAL_NOT_PENDING");
      }
      await tx.room.update({
        where: { id: participant.roomId },
        data: { version: { increment: 1 }, ...this.activityData() },
      });
    });
  }

  async reviewProposal(
    participant: SessionParticipant,
    proposalId: string,
    decision: "accept" | "reject",
  ): Promise<void> {
    this.assertHost(participant);
    await this.assertEditable(participant.roomId);
    await this.prisma.$transaction(async (tx) => {
      await this.lockRoom(tx, participant.roomId, RoomStatus.LOBBY);
      const claimed = await tx.proposal.updateMany({
        where: {
          id: proposalId,
          roomId: participant.roomId,
          status: ProposalStatus.PENDING,
        },
        data: {
          status:
            decision === "accept" ? ProposalStatus.ACCEPTED : ProposalStatus.REJECTED,
          reviewedAt: new Date(),
        },
      });
      if (claimed.count !== 1) {
        throw new NotFoundException("PROPOSAL_NOT_PENDING");
      }
      const proposal = await tx.proposal.findUniqueOrThrow({
        where: { id: proposalId },
        select: { label: true },
      });
      if (decision === "accept") {
        const count = await tx.option.count({ where: { roomId: participant.roomId } });
        if (count >= MAX_OPTIONS)
          throw new BadRequestException("Достигнут лимит слотов");
        // The whole review rolls back, so the proposal stays pending for the host to reject.
        await this.assertNewOptionLabel(tx, participant.roomId, proposal.label);
        const option = await tx.option.create({
          data: {
            roomId: participant.roomId,
            label: cleanOptionLabel(proposal.label),
            position: count,
          },
          select: { id: true },
        });
        await this.giveNewOptionEqualChance(tx, participant.roomId, option.id);
        // Copies of the idea from other guests can never be added now, so they go too.
        const key = optionLabelKey(proposal.label);
        const otherPending = await tx.proposal.findMany({
          where: {
            roomId: participant.roomId,
            status: ProposalStatus.PENDING,
            id: { not: proposalId },
          },
          select: { id: true, label: true },
        });
        const copies = otherPending
          .filter((pending) => optionLabelKey(pending.label) === key)
          .map((pending) => pending.id);
        if (copies.length > 0) {
          await tx.proposal.deleteMany({ where: { id: { in: copies } } });
        }
      }
      await tx.room.update({
        where: { id: participant.roomId },
        data: { version: { increment: 1 }, ...this.activityData() },
      });
      await tx.proposal.delete({ where: { id: proposalId } });
    });
  }

  async kickParticipant(
    participant: SessionParticipant,
    targetParticipantId: string,
  ): Promise<void> {
    this.assertHost(participant);
    await this.assertRoomActive(participant.roomId);
    await this.prisma.$transaction(async (tx) => {
      await this.lockRoom(tx, participant.roomId);
      const target = await tx.participant.findFirst({
        where: { id: targetParticipantId, roomId: participant.roomId },
        select: { id: true, role: true },
      });
      if (!target) {
        throw new NotFoundException("PARTICIPANT_NOT_FOUND");
      }
      if (target.role === ParticipantRole.HOST) {
        throw new BadRequestException("CANNOT_REMOVE_HOST");
      }
      await tx.participant.delete({ where: { id: target.id } });
      await tx.room.update({
        where: { id: participant.roomId },
        data: { version: { increment: 1 }, ...this.activityData() },
      });
    });
  }

  async setSpinPermission(
    participant: SessionParticipant,
    targetParticipantId: string,
    canSpin: boolean,
  ): Promise<void> {
    this.assertHost(participant);
    await this.assertRoomActive(participant.roomId);
    await this.prisma.$transaction(async (tx) => {
      await this.lockRoom(tx, participant.roomId);
      const target = await tx.participant.findFirst({
        where: { id: targetParticipantId, roomId: participant.roomId },
        select: { id: true, role: true },
      });
      if (!target) {
        throw new NotFoundException("PARTICIPANT_NOT_FOUND");
      }
      if (target.role === ParticipantRole.HOST) {
        throw new BadRequestException("CANNOT_CHANGE_HOST_SPIN_PERMISSION");
      }
      await tx.participant.update({
        where: { id: target.id },
        data: { canSpin },
      });
      await tx.room.update({
        where: { id: participant.roomId },
        data: { version: { increment: 1 }, ...this.activityData() },
      });
    });
  }

  async spin(
    participant: SessionParticipant,
    requestId: string,
    durationMs?: number,
  ): Promise<PublicRoomState["activeSpin"]> {
    await this.assertRoomActive(participant.roomId);
    await this.assertCanSpin(participant);
    const existing = await this.prisma.spin.findUnique({
      where: { roomId_requestId: { roomId: participant.roomId, requestId } },
    });
    if (existing) {
      return {
        id: existing.id,
        optionsSnapshot: existing.optionsSnapshot as PublicRoomState["options"],
        winnerIndex: existing.winnerIndex,
        winnerLabel: existing.winnerLabel,
        startedAt: existing.startedAt.toISOString(),
        durationMs: existing.durationMs,
        finalRotation: existing.finalRotation,
      };
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const claim = await tx.room.updateMany({
        where: {
          id: participant.roomId,
          status: RoomStatus.LOBBY,
          expiresAt: { gt: new Date() },
        },
        data: { status: RoomStatus.SPINNING },
      });
      if (claim.count !== 1) throw new BadRequestException("Колесо уже вращается");

      const room = await tx.room.findUniqueOrThrow({
        where: { id: participant.roomId },
        include: { options: { orderBy: { position: "asc" } } },
      });
      const eligibleOptions =
        room.selectionMode === SelectionMode.ELIMINATION
          ? room.options.filter((option) => option.excludedAt === null)
          : room.options;
      if (eligibleOptions.length < 2) {
        throw new BadRequestException("NOT_ENOUGH_AVAILABLE_OPTIONS");
      }
      // The host may spin with a new length, which becomes the room setting; a leader always
      // uses the setting, so every spin in the room lasts as long as the host chose.
      const spinDuration =
        participant.role === ParticipantRole.HOST && durationMs !== undefined
          ? durationMs
          : room.spinDurationMs;
      const optionWeights = eligibleOptions.map((option) => Number(option.weight ?? 1));
      const winnerIndex = selectWeightedIndex(optionWeights);
      const winner = eligibleOptions[winnerIndex];
      const finalRotation = calculateFinalRotation({
        optionWeights,
        winnerIndex,
        currentRotation: room.currentRotation,
        durationMs: spinDuration,
      });
      const startedAt = new Date(Date.now() + 350);
      const snapshot = eligibleOptions.map(({ id, label, weight, position }) => ({
        id,
        label,
        weight: Number(weight ?? 1),
        position,
        excluded: false,
      }));
      const spin = await tx.spin.create({
        data: {
          roomId: room.id,
          requestId,
          optionsSnapshot: snapshot,
          winnerOptionId: winner.id,
          winnerIndex,
          winnerLabel: winner.label,
          startedAt,
          durationMs: spinDuration,
          finalRotation,
        },
      });
      await tx.room.update({
        where: { id: room.id },
        data: {
          activeSpinId: spin.id,
          currentRotation: finalRotation,
          spinDurationMs: spinDuration,
          version: { increment: 1 },
          ...this.activityData(),
        },
      });
      return spin;
    });

    return {
      id: result.id,
      optionsSnapshot: result.optionsSnapshot as PublicRoomState["options"],
      winnerIndex: result.winnerIndex,
      winnerLabel: result.winnerLabel,
      startedAt: result.startedAt.toISOString(),
      durationMs: result.durationMs,
      finalRotation: result.finalRotation,
    };
  }

  async finishSpin(roomId: string, spinId: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const result = await tx.room.updateMany({
        where: { id: roomId, status: RoomStatus.SPINNING, activeSpinId: spinId },
        data: {
          status: RoomStatus.LOBBY,
          activeSpinId: null,
          version: { increment: 1 },
          ...this.activityData(),
        },
      });
      if (result.count !== 1) return false;
      // Counts the distinct UTC days with a finished spin, so stats can see rooms that come back.
      await tx.$executeRaw`
        UPDATE "Room"
        SET "spinDays" = "spinDays" + 1,
          "lastSpinDay" = (NOW() AT TIME ZONE 'UTC')::date
        WHERE id = ${roomId}
          AND "lastSpinDay" IS DISTINCT FROM (NOW() AT TIME ZONE 'UTC')::date
      `;

      const [room, spin] = await Promise.all([
        tx.room.findUnique({
          where: { id: roomId },
          select: { selectionMode: true },
        }),
        tx.spin.findUnique({
          where: { id: spinId },
          select: { winnerOptionId: true },
        }),
      ]);
      if (room?.selectionMode === SelectionMode.ELIMINATION && spin) {
        await tx.option.updateMany({
          where: {
            id: spin.winnerOptionId,
            roomId,
            excludedAt: null,
          },
          data: { excludedAt: new Date() },
        });
      }

      const retained = await tx.spin.findMany({
        where: { roomId },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: HISTORY_LIMIT,
        select: { id: true },
      });
      await tx.spin.deleteMany({
        where: {
          roomId,
          id: { notIn: retained.map(({ id }) => id) },
        },
      });
      return true;
    });
  }

  async cancelSpin(participant: SessionParticipant): Promise<string> {
    this.assertHost(participant);
    return this.prisma.$transaction(async (tx) => {
      const room = await tx.room.findUnique({
        where: { id: participant.roomId },
        select: { status: true, activeSpinId: true },
      });
      if (room?.status !== RoomStatus.SPINNING || !room.activeSpinId) {
        throw new BadRequestException("Нет активного вращения");
      }

      const canceled = await tx.room.updateMany({
        where: {
          id: participant.roomId,
          status: RoomStatus.SPINNING,
          activeSpinId: room.activeSpinId,
        },
        data: {
          status: RoomStatus.LOBBY,
          activeSpinId: null,
          version: { increment: 1 },
          ...this.activityData(),
        },
      });
      if (canceled.count !== 1) {
        throw new BadRequestException("Вращение уже завершилось");
      }
      await tx.spin.deleteMany({ where: { id: room.activeSpinId } });
      return room.activeSpinId;
    });
  }

  private async finalizeSpinIfNeeded(code: string): Promise<void> {
    const room = await this.prisma.room.findUnique({
      where: { code },
      select: { id: true, status: true, activeSpinId: true },
    });
    if (room?.status !== RoomStatus.SPINNING || !room.activeSpinId) return;
    const spin = await this.prisma.spin.findUnique({
      where: { id: room.activeSpinId },
      select: { startedAt: true, durationMs: true },
    });
    if (!spin || spin.startedAt.getTime() + spin.durationMs <= Date.now()) {
      await this.finishSpin(room.id, room.activeSpinId);
    }
  }

  private assertHost(participant: SessionParticipant): void {
    if (participant.role !== ParticipantRole.HOST) {
      throw new ForbiddenException("Это действие доступно только host");
    }
  }

  private async assertCanSpin(participant: SessionParticipant): Promise<void> {
    if (participant.role === ParticipantRole.HOST) return;
    const currentParticipant = await this.prisma.participant.findFirst({
      where: { id: participant.id, roomId: participant.roomId },
      select: { canSpin: true },
    });
    if (!currentParticipant?.canSpin) {
      throw new ForbiddenException("SPIN_PERMISSION_REQUIRED");
    }
  }

  private async assertEditable(roomId: string): Promise<void> {
    const room = await this.prisma.room.findUnique({
      where: { id: roomId },
      select: { status: true, expiresAt: true },
    });
    if (!this.isRoomActive(room) || room.status !== RoomStatus.LOBBY) {
      throw new BadRequestException("Дождитесь окончания вращения");
    }
  }

  private async assertAcceptingProposals(roomId: string): Promise<void> {
    const room = await this.prisma.room.findUnique({
      where: { id: roomId },
      select: { status: true, expiresAt: true },
    });
    if (!this.isRoomActive(room)) {
      throw new BadRequestException("Комната не найдена или уже закрыта");
    }
  }

  private async assertRoomActive(roomId: string): Promise<void> {
    const room = await this.prisma.room.findUnique({
      where: { id: roomId },
      select: { status: true, expiresAt: true },
    });
    if (!this.isRoomActive(room)) {
      throw new BadRequestException("Комната не найдена или уже закрыта");
    }
  }

  private isRoomActive(
    room: { status: RoomStatus; expiresAt: Date } | null,
  ): room is { status: RoomStatus; expiresAt: Date } {
    return Boolean(
      room && room.status !== RoomStatus.CLOSED && room.expiresAt > new Date(),
    );
  }

  private async lockRoom(
    tx: Prisma.TransactionClient,
    roomId: string,
    requiredStatus?: RoomStatus,
  ): Promise<void> {
    const rooms = await tx.$queryRaw<Array<{ status: RoomStatus; expiresAt: Date }>>`
      SELECT status, "expiresAt"
      FROM "Room"
      WHERE id = ${roomId}
      FOR UPDATE
    `;
    const room = rooms[0] ?? null;
    if (!this.isRoomActive(room)) {
      throw new BadRequestException("Комната не найдена или уже закрыта");
    }
    if (requiredStatus && room.status !== requiredStatus) {
      throw new BadRequestException("Дождитесь окончания вращения");
    }
  }

  private async normalizeOptionChances(
    tx: Prisma.TransactionClient,
    roomId: string,
  ): Promise<void> {
    const options = await this.findActiveOptionWeights(tx, roomId);
    const distribution = normalizeChanceWeights(options);
    await this.saveOptionWeights(tx, distribution);
    await this.rescaleSetAsideWeights(tx, roomId, options, distribution);
  }

  private async giveNewOptionEqualChance(
    tx: Prisma.TransactionClient,
    roomId: string,
    optionId: string,
  ): Promise<void> {
    const options = await this.findActiveOptionWeights(tx, roomId);
    const distribution = addOptionWithEqualChance(options, optionId);
    await this.saveOptionWeights(tx, distribution);
    await this.rescaleSetAsideWeights(
      tx,
      roomId,
      options.filter((option) => option.id !== optionId),
      distribution,
    );
  }

  private async rescaleSetAsideWeights(
    tx: Prisma.TransactionClient,
    roomId: string,
    reference: WeightedOption[],
    distribution: WeightedOption[],
  ): Promise<void> {
    const setAside = await tx.option.findMany({
      where: { roomId, excludedAt: { not: null } },
      select: { id: true, weight: true },
    });
    if (!setAside.length) return;
    const current = setAside.map((option) => ({
      id: option.id,
      weight: Number(option.weight),
    }));
    const scaled = scaleSetAsideWeights(current, reference, distribution);
    await this.saveOptionWeights(
      tx,
      scaled.filter((option, index) => option.weight !== current[index].weight),
    );
  }

  private async assertNewOptionLabel(
    tx: Prisma.TransactionClient,
    roomId: string,
    label: string,
  ): Promise<void> {
    const key = optionLabelKey(label);
    const options = await tx.option.findMany({
      where: { roomId },
      select: { label: true },
    });
    if (options.some((option) => optionLabelKey(option.label) === key)) {
      throw new BadRequestException("OPTION_ALREADY_EXISTS");
    }
  }

  // A guest is told only about a copy of their own pending idea. Other guests' ideas stay hidden
  // from them, so a copy from someone else is removed when the host adds the first one.
  private async assertNewOwnProposalLabel(
    tx: Prisma.TransactionClient,
    participant: SessionParticipant,
    label: string,
    exceptProposalId?: string,
  ): Promise<void> {
    const key = optionLabelKey(label);
    const pending = await tx.proposal.findMany({
      where: {
        roomId: participant.roomId,
        participantId: participant.id,
        status: ProposalStatus.PENDING,
        ...(exceptProposalId ? { id: { not: exceptProposalId } } : {}),
      },
      select: { label: true },
    });
    if (pending.some((proposal) => optionLabelKey(proposal.label) === key)) {
      throw new BadRequestException("PROPOSAL_ALREADY_EXISTS");
    }
  }

  private async findActiveOptionWeights(
    tx: Prisma.TransactionClient,
    roomId: string,
  ): Promise<WeightedOption[]> {
    const options = await tx.option.findMany({
      where: { roomId, excludedAt: null },
      orderBy: { position: "asc" },
      select: { id: true, weight: true },
    });
    return options.map((option) => ({ id: option.id, weight: Number(option.weight) }));
  }

  private async saveOptionWeights(
    tx: Prisma.TransactionClient,
    distribution: WeightedOption[],
  ): Promise<void> {
    for (const option of distribution) {
      await tx.option.update({
        where: { id: option.id },
        data: { weight: option.weight },
      });
    }
  }

  private async lockParticipant(
    tx: Prisma.TransactionClient,
    participantId: string,
  ): Promise<void> {
    await tx.$queryRaw`
      SELECT id
      FROM "Participant"
      WHERE id = ${participantId}
      FOR UPDATE
    `;
  }

  private activityData(): { lastActivityAt: Date; expiresAt: Date } {
    const now = new Date();
    return { lastActivityAt: now, expiresAt: new Date(now.getTime() + ROOM_TTL_MS) };
  }

  // One case only, without look-alikes (0/O, 1/I), so a code can be read out and typed.
  private generateCode(): string {
    const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    return Array.from({ length: 8 }, () => alphabet[randomInt(alphabet.length)]).join(
      "",
    );
  }
}
