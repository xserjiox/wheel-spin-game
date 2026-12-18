import { BadRequestException } from "@nestjs/common";
import { ParticipantRole, ProposalStatus, RoomStatus } from "@prisma/client";
import { describe, expect, it, vi } from "vitest";
import { RoomsService } from "../src/modules/rooms/application/rooms.service";
import type { PrismaService } from "../src/shared/database/prisma.service";
import { SessionService } from "../src/shared/security/session.service";

const guest = {
  id: "guest-id",
  roomId: "room-id",
  displayName: "Guest",
  normalizedName: "guest",
  role: ParticipantRole.GUEST,
  sessionHash: "guest-session",
};

type OptionQuery = {
  where?: { excludedAt?: unknown };
  select?: { label?: boolean };
};

const host = {
  ...guest,
  id: "host-id",
  displayName: "Host",
  normalizedName: "host",
  role: ParticipantRole.HOST,
  sessionHash: "host-session",
};

describe("own proposals", () => {
  it("updates only a pending proposal owned by the current guest", async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const roomUpdate = vi.fn().mockResolvedValue({});
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([
        {
          status: RoomStatus.SPINNING,
          expiresAt: new Date("2099-01-01T00:00:00.000Z"),
        },
      ]),
      proposal: { updateMany },
      option: { findMany: vi.fn().mockResolvedValue([{ label: "Pizza" }]) },
      room: { update: roomUpdate },
    };
    const prisma = {
      room: {
        findUnique: vi.fn().mockResolvedValue({
          status: RoomStatus.SPINNING,
          expiresAt: new Date("2099-01-01T00:00:00.000Z"),
        }),
      },
      $transaction: vi.fn(async (operation) => operation(tx)),
    } as unknown as PrismaService;
    const service = new RoomsService(prisma, new SessionService());

    await expect(
      service.updateOwnProposal(guest, "proposal-id", "Edited idea"),
    ).resolves.toBeUndefined();
    expect(updateMany).toHaveBeenCalledWith({
      where: {
        id: "proposal-id",
        roomId: guest.roomId,
        participantId: guest.id,
        status: ProposalStatus.PENDING,
      },
      data: { label: "Edited idea" },
    });
    expect(roomUpdate).toHaveBeenCalledOnce();
  });

  function createGuestProposalService(existingLabels: string[]) {
    const proposalCreate = vi.fn().mockResolvedValue({});
    const proposalUpdateMany = vi.fn().mockResolvedValue({ count: 1 });
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([
        {
          status: RoomStatus.LOBBY,
          expiresAt: new Date("2099-01-01T00:00:00.000Z"),
        },
      ]),
      proposal: {
        count: vi.fn().mockResolvedValue(0),
        create: proposalCreate,
        updateMany: proposalUpdateMany,
      },
      option: {
        findMany: vi.fn().mockResolvedValue(existingLabels.map((label) => ({ label }))),
      },
      room: { update: vi.fn().mockResolvedValue({}) },
    };
    const prisma = {
      room: {
        findUnique: vi.fn().mockResolvedValue({
          status: RoomStatus.LOBBY,
          expiresAt: new Date("2099-01-01T00:00:00.000Z"),
        }),
      },
      $transaction: vi.fn(async (operation) => operation(tx)),
    } as unknown as PrismaService;
    return {
      service: new RoomsService(prisma, new SessionService()),
      proposalCreate,
      proposalUpdateMany,
    };
  }

  it("refuses an idea that is already on the wheel when a guest suggests it", async () => {
    const { service, proposalCreate } = createGuestProposalService(["Pizza", "Sushi"]);

    await expect(service.createProposal(guest, "  pizza ")).rejects.toThrow(
      "OPTION_ALREADY_EXISTS",
    );
    expect(proposalCreate).not.toHaveBeenCalled();
  });

  it("refuses to edit an idea into a copy of a slot", async () => {
    const { service, proposalUpdateMany } = createGuestProposalService(["Pizza"]);

    await expect(
      service.updateOwnProposal(guest, "proposal-id", "PIZZA"),
    ).rejects.toThrow("OPTION_ALREADY_EXISTS");
    expect(proposalUpdateMany).not.toHaveBeenCalled();
  });

  it("does not delete another guest's or an already handled proposal", async () => {
    const roomUpdate = vi.fn();
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([
        {
          status: RoomStatus.LOBBY,
          expiresAt: new Date("2099-01-01T00:00:00.000Z"),
        },
      ]),
      proposal: { deleteMany: vi.fn().mockResolvedValue({ count: 0 }) },
      room: { update: roomUpdate },
    };
    const prisma = {
      room: {
        findUnique: vi.fn().mockResolvedValue({
          status: RoomStatus.LOBBY,
          expiresAt: new Date("2099-01-01T00:00:00.000Z"),
        }),
      },
      $transaction: vi.fn(async (operation) => operation(tx)),
    } as unknown as PrismaService;
    const service = new RoomsService(prisma, new SessionService());

    await expect(
      service.removeOwnProposal(guest, "unavailable-proposal"),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(roomUpdate).not.toHaveBeenCalled();
  });

  function createReviewService(proposalLabel: string, existingLabels: string[]) {
    const optionCreate = vi.fn().mockResolvedValue({});
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([
        {
          status: RoomStatus.LOBBY,
          expiresAt: new Date("2099-01-01T00:00:00.000Z"),
        },
      ]),
      proposal: {
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        findUniqueOrThrow: vi.fn().mockResolvedValue({ label: proposalLabel }),
        delete: vi.fn().mockResolvedValue({}),
      },
      option: {
        count: vi.fn().mockResolvedValue(2),
        create: optionCreate,
        findMany: vi.fn(({ where, select }: OptionQuery = {}) => {
          if (select?.label) {
            return Promise.resolve(existingLabels.map((label) => ({ label })));
          }
          if (where?.excludedAt !== null && typeof where?.excludedAt === "object") {
            return Promise.resolve([]);
          }
          return Promise.resolve([
            { id: "one", weight: 1 },
            { id: "two", weight: 1 },
            { id: "three", weight: 1 },
          ]);
        }),
        update: vi.fn().mockResolvedValue({}),
      },
      room: { update: vi.fn().mockResolvedValue({}) },
    };
    const prisma = {
      room: {
        findUnique: vi.fn().mockResolvedValue({
          status: RoomStatus.LOBBY,
          expiresAt: new Date("2099-01-01T00:00:00.000Z"),
        }),
      },
      $transaction: vi.fn(async (operation) => operation(tx)),
    } as unknown as PrismaService;
    return {
      service: new RoomsService(prisma, new SessionService()),
      tx,
      optionCreate,
    };
  }

  it("refuses to accept an idea that is already on the wheel", async () => {
    const { service, tx, optionCreate } = createReviewService("pizza", [
      "Pizza",
      "Sushi",
    ]);

    await expect(service.reviewProposal(host, "proposal-id", "accept")).rejects.toThrow(
      "OPTION_ALREADY_EXISTS",
    );
    expect(optionCreate).not.toHaveBeenCalled();
    expect(tx.proposal.delete).not.toHaveBeenCalled();
  });

  it("accepts the latest proposal label after atomically claiming it", async () => {
    const { service, tx, optionCreate } = createReviewService("Latest label", [
      "One",
      "Two",
    ]);

    await service.reviewProposal(host, "proposal-id", "accept");

    expect(tx.proposal.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: ProposalStatus.PENDING }),
      }),
    );
    expect(optionCreate).toHaveBeenCalledWith({
      data: {
        roomId: host.roomId,
        label: "Latest label",
        position: 2,
      },
      select: { id: true },
    });
    expect(tx.proposal.delete).toHaveBeenCalledWith({
      where: { id: "proposal-id" },
    });
  });
});
