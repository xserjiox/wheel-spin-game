import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { ParticipantRole, RoomStatus } from "@prisma/client";
import { describe, expect, it, vi } from "vitest";
import { RoomsService } from "../src/modules/rooms/application/rooms.service";
import {
  addOptionWithEqualChance,
  normalizeChanceWeights,
  redistributeChanceWeights,
  scaleSetAsideWeights,
} from "../src/modules/rooms/domain/wheel-engine";
import type { PrismaService } from "../src/shared/database/prisma.service";
import { SessionService } from "../src/shared/security/session.service";

const host = {
  id: "host-id",
  roomId: "room-id",
  displayName: "Host",
  normalizedName: "host",
  role: ParticipantRole.HOST,
  sessionHash: "host-session",
};

const activeOptions = Array.from({ length: 5 }, (_, index) => ({
  id: `option-${index + 1}`,
  weight: 1,
}));

type OptionQuery = {
  where?: { excludedAt?: unknown };
  select?: { label?: boolean };
};

type TestOption = { id: string; weight: number; chanceLocked?: boolean };

function createPrisma(
  options: TestOption[] = activeOptions,
  setAside: Array<{ id: string; weight: number }> = [],
  labels: string[] = options.map((option) => `Label ${option.id}`),
) {
  const optionUpdate = vi.fn().mockResolvedValue({});
  const roomUpdate = vi.fn().mockResolvedValue({});
  const transaction = {
    $queryRaw: vi
      .fn()
      .mockResolvedValue([
        { status: RoomStatus.LOBBY, expiresAt: new Date("2099-01-01") },
      ]),
    option: {
      count: vi.fn().mockResolvedValue(options.length - 1),
      create: vi.fn().mockResolvedValue({ id: options.at(-1)?.id }),
      // Answers the three option queries the service makes: labels, set-aside, active.
      findMany: vi.fn(({ where, select }: OptionQuery = {}) => {
        if (select?.label) return Promise.resolve(labels.map((label) => ({ label })));
        if (where?.excludedAt !== null && typeof where?.excludedAt === "object") {
          return Promise.resolve(setAside);
        }
        return Promise.resolve(options);
      }),
      update: optionUpdate,
      updateMany: vi.fn().mockResolvedValue({ count: options.length }),
      findFirst: vi.fn().mockResolvedValue({ id: "removed", position: options.length }),
      delete: vi.fn().mockResolvedValue({}),
    },
    room: {
      update: roomUpdate,
      findUniqueOrThrow: vi.fn().mockResolvedValue({ selectionMode: "ELIMINATION" }),
    },
  };
  const prisma = {
    room: {
      findUnique: vi.fn().mockResolvedValue({
        status: RoomStatus.LOBBY,
        expiresAt: new Date("2099-01-01"),
      }),
    },
    $transaction: vi.fn((action: (client: typeof transaction) => Promise<void>) =>
      action(transaction),
    ),
  } as unknown as PrismaService;

  return { prisma, transaction, optionUpdate, roomUpdate };
}

describe("option chances", () => {
  it("lets the host set 96 percent while keeping the other four slots at 1 percent", async () => {
    const { prisma, optionUpdate, roomUpdate } = createPrisma();

    await new RoomsService(prisma, new SessionService()).updateOptionChance(
      host,
      "option-1",
      96,
    );

    expect(optionUpdate.mock.calls.map(([input]) => input)).toEqual([
      { where: { id: "option-1" }, data: { weight: 96 } },
      { where: { id: "option-2" }, data: { weight: 1 } },
      { where: { id: "option-3" }, data: { weight: 1 } },
      { where: { id: "option-4" }, data: { weight: 1 } },
      { where: { id: "option-5" }, data: { weight: 1 } },
      // A chance set by hand locks the slot.
      { where: { id: "option-1" }, data: { chanceLocked: true } },
    ]);
    expect(roomUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: host.roomId },
        data: expect.objectContaining({ version: { increment: 1 } }),
      }),
    );
  });

  it("rejects guests, unknown options, and chances above the dynamic maximum", async () => {
    const service = new RoomsService({} as PrismaService, new SessionService());
    await expect(
      service.updateOptionChance(
        { ...host, role: ParticipantRole.GUEST },
        "option-1",
        20,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);

    const missing = createPrisma([]);
    await expect(
      new RoomsService(missing.prisma, new SessionService()).updateOptionChance(
        host,
        "missing-id",
        20,
      ),
    ).rejects.toBeInstanceOf(NotFoundException);

    const sixOptions = [...activeOptions, { id: "option-6", weight: 1 }];
    const aboveMaximum = createPrisma(sixOptions);
    await expect(
      new RoomsService(aboveMaximum.prisma, new SessionService()).updateOptionChance(
        host,
        "option-1",
        96,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe("set-aside slots in no-repeat mode", () => {
  it("keep their share of the whole wheel when the host changes a chance", async () => {
    // Seven slots in play with equal weights, one slot set aside after it won.
    const options = Array.from({ length: 7 }, (_, index) => ({
      id: `option-${index + 1}`,
      weight: 1,
    }));
    const { prisma, optionUpdate } = createPrisma(options, [
      { id: "set-aside", weight: 1 },
    ]);

    await new RoomsService(prisma, new SessionService()).updateOptionChance(
      host,
      "option-1",
      50,
    );

    // The slots in play went from 7 to 100 in total, so the set-aside slot follows and
    // still holds one eighth of the whole wheel when it comes back.
    expect(optionUpdate).toHaveBeenCalledWith({
      where: { id: "set-aside" },
      data: { weight: 14.29 },
    });
  });

  it("come back the same way whichever slot was edited to reach a screen", async () => {
    // 50 / 30 / 20 and A rests, so the host sees B 60 and C 40. Both edits show 80 / 20.
    const options = [
      { id: "b", weight: 30 },
      { id: "c", weight: 20 },
    ];
    const raiseB = createPrisma(options, [{ id: "a", weight: 50 }]);
    await new RoomsService(raiseB.prisma, new SessionService()).updateOptionChance(
      host,
      "b",
      80,
    );
    const lowerC = createPrisma(options, [{ id: "a", weight: 50 }]);
    await new RoomsService(lowerC.prisma, new SessionService()).updateOptionChance(
      host,
      "c",
      20,
    );

    // A gets back half of the wheel either way: 100 / 80 / 20 is 50 / 40 / 10.
    for (const { optionUpdate } of [raiseB, lowerC]) {
      expect(optionUpdate).toHaveBeenCalledWith({
        where: { id: "a" },
        data: { weight: 100 },
      });
    }
  });

  it("come back with the same share as the slots they were equal to", () => {
    const before = [
      { id: "a", weight: 1 },
      { id: "b", weight: 1 },
    ];
    const after = [
      { id: "target", weight: 50 },
      { id: "a", weight: 25 },
      { id: "b", weight: 25 },
    ];

    expect(scaleSetAsideWeights([{ id: "rested", weight: 1 }], before, after)).toEqual([
      { id: "rested", weight: 25 },
    ]);
  });

  it("never drop below the smallest stored weight", () => {
    expect(
      scaleSetAsideWeights(
        [{ id: "rested", weight: 0.01 }],
        [{ id: "a", weight: 100 }],
        [{ id: "a", weight: 1 }],
      ),
    ).toEqual([{ id: "rested", weight: 0.01 }]);
  });

  it("stay as they are when nothing was rescaled", () => {
    const setAside = [{ id: "rested", weight: 7 }];
    expect(
      scaleSetAsideWeights(
        setAside,
        [{ id: "a", weight: 3 }],
        [{ id: "a", weight: 3 }],
      ),
    ).toBe(setAside);
  });
});

describe("equal chances for new and existing slots", () => {
  it("keeps an even wheel even when a slot is added", () => {
    // Weights left behind by an earlier normalization, plus the fresh slot.
    const distribution = addOptionWithEqualChance(
      [
        { id: "a", weight: 24.8 },
        { id: "b", weight: 24.8 },
        { id: "c", weight: 24.7 },
        { id: "d", weight: 24.7 },
        { id: "new", weight: 1 },
      ],
      "new",
    );

    expect(distribution.map((option) => option.weight)).toEqual([20, 20, 20, 20, 20]);
  });

  it("gives a new slot an average share and keeps tuned proportions", () => {
    const distribution = addOptionWithEqualChance(
      [
        { id: "a", weight: 50 },
        { id: "b", weight: 25 },
        { id: "c", weight: 25 },
        { id: "new", weight: 1 },
      ],
      "new",
    );

    const byId = new Map(distribution.map((option) => [option.id, option.weight]));
    expect(byId.get("new")).toBe(25);
    expect(byId.get("a")).toBe(37.5);
    expect(byId.get("b")).toBe(18.8);
    expect(byId.get("c")).toBe(18.7);
  });

  it("stores the new slot with an equal share when the host adds it", async () => {
    const options = [
      { id: "option-1", weight: 25 },
      { id: "option-2", weight: 25 },
      { id: "option-3", weight: 25 },
      { id: "option-4", weight: 25 },
      { id: "option-5", weight: 1 },
    ];
    const { prisma, transaction, optionUpdate } = createPrisma(options);

    await new RoomsService(prisma, new SessionService()).addOption(host, "Fifth");

    expect(transaction.option.create).toHaveBeenCalledWith({
      data: { roomId: host.roomId, label: "Fifth", position: 4 },
      select: { id: true },
    });
    expect(optionUpdate.mock.calls.map(([input]) => input.data.weight)).toEqual([
      20, 20, 20, 20, 20,
    ]);
  });

  it("refuses a slot that only differs in case or spacing from an existing one", async () => {
    const options = [
      { id: "option-1", weight: 1 },
      { id: "option-2", weight: 1 },
      { id: "option-3", weight: 1 },
    ];
    const { prisma, transaction } = createPrisma(options, [], ["Anna", "Boris"]);

    await expect(
      new RoomsService(prisma, new SessionService()).addOption(host, "  aNNa "),
    ).rejects.toThrow("OPTION_ALREADY_EXISTS");
    expect(transaction.option.create).not.toHaveBeenCalled();
  });

  it("stores a new slot with collapsed spacing", async () => {
    const { prisma, transaction } = createPrisma();

    await new RoomsService(prisma, new SessionService()).addOption(
      host,
      " Pizza   bar ",
    );

    expect(transaction.option.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ label: "Pizza bar" }),
      }),
    );
  });

  it("lets only the host make every chance equal", async () => {
    const { prisma, transaction, roomUpdate } = createPrisma();
    transaction.option.count.mockResolvedValue(5);
    const service = new RoomsService(prisma, new SessionService());

    await expect(
      service.equalizeOptionChances({ ...host, role: ParticipantRole.GUEST }),
    ).rejects.toBeInstanceOf(ForbiddenException);

    await service.equalizeOptionChances(host);

    expect(transaction.option.updateMany).toHaveBeenCalledWith({
      where: { roomId: host.roomId },
      data: { weight: 20, chanceLocked: false },
    });
    expect(roomUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ version: { increment: 1 } }),
      }),
    );
  });
});

describe("locked chances", () => {
  const weightsOf = (distribution: Array<{ id: string; weight: number }>) =>
    Object.fromEntries(distribution.map((option) => [option.id, option.weight]));

  it("keep a slot the host already set while another one is tuned", () => {
    const distribution = redistributeChanceWeights(
      [
        { id: "a", weight: 40 },
        { id: "b", weight: 20 },
        { id: "c", weight: 20 },
        { id: "d", weight: 20 },
      ],
      "b",
      40,
      new Set(["a"]),
    );

    expect(weightsOf(distribution)).toEqual({ a: 40, b: 40, c: 10, d: 10 });
  });

  it("give way proportionally only when the other slots reach one percent", () => {
    const distribution = redistributeChanceWeights(
      [
        { id: "a", weight: 40 },
        { id: "b", weight: 40 },
        { id: "c", weight: 10 },
        { id: "d", weight: 10 },
      ],
      "c",
      30,
      new Set(["a", "b"]),
    );

    expect(weightsOf(distribution)).toEqual({ a: 34.5, b: 34.5, c: 30, d: 1 });
  });

  it("store an edit that ends even as exactly equal shares", () => {
    const distribution = redistributeChanceWeights(
      [
        { id: "a", weight: 50 },
        { id: "b", weight: 25 },
        { id: "c", weight: 25 },
      ],
      "a",
      33.3,
    );

    expect(distribution.map((option) => option.weight)).toEqual([33.33, 33.33, 33.33]);
    expect(
      normalizeChanceWeights([
        { id: "a", weight: 33.4 },
        { id: "b", weight: 33.3 },
        { id: "c", weight: 33.3 },
      ]).map((option) => option.weight),
    ).toEqual([33.33, 33.33, 33.33]);
  });

  it("keep the rounded chance the host sees", () => {
    // Exactly equal thirds: the locked slot shows 33.3 and keeps it.
    const distribution = redistributeChanceWeights(
      [
        { id: "a", weight: 1 },
        { id: "b", weight: 1 },
        { id: "c", weight: 1 },
      ],
      "b",
      50,
      new Set(["a"]),
    );

    expect(weightsOf(distribution)).toEqual({ a: 33.3, b: 50, c: 16.7 });
  });

  it("are refused for a lone slot, which has nothing to share with", async () => {
    const { prisma } = createPrisma([{ id: "option-1", weight: 1 }]);

    await expect(
      new RoomsService(prisma, new SessionService()).updateOptionChance(
        host,
        "option-1",
        50,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("are passed to the redistribution when the host sets a chance", async () => {
    const { prisma, optionUpdate } = createPrisma([
      { id: "a", weight: 40, chanceLocked: true },
      { id: "b", weight: 20 },
      { id: "c", weight: 20 },
      { id: "d", weight: 20 },
    ]);

    await new RoomsService(prisma, new SessionService()).updateOptionChance(
      host,
      "b",
      40,
    );

    expect(optionUpdate.mock.calls.map(([input]) => input)).toEqual([
      { where: { id: "a" }, data: { weight: 40 } },
      { where: { id: "b" }, data: { weight: 40 } },
      { where: { id: "c" }, data: { weight: 10 } },
      { where: { id: "d" }, data: { weight: 10 } },
      { where: { id: "b" }, data: { chanceLocked: true } },
    ]);
  });

  it("are removed by a reset, which gives the slot an average share", async () => {
    const { prisma, optionUpdate } = createPrisma([
      { id: "a", weight: 40, chanceLocked: true },
      { id: "b", weight: 40, chanceLocked: true },
      { id: "c", weight: 10 },
      { id: "d", weight: 10 },
    ]);

    await new RoomsService(prisma, new SessionService()).resetOptionChance(host, "a");

    expect(optionUpdate.mock.calls.map(([input]) => input)).toEqual([
      { where: { id: "a" }, data: { weight: 25 } },
      { where: { id: "b" }, data: { weight: 40 } },
      { where: { id: "c" }, data: { weight: 17.5 } },
      { where: { id: "d" }, data: { weight: 17.5 } },
      { where: { id: "a" }, data: { chanceLocked: false } },
    ]);
  });

  it("can be removed without changing any chance", async () => {
    const { prisma, transaction, optionUpdate, roomUpdate } = createPrisma();
    transaction.option.updateMany.mockResolvedValue({ count: 1 });

    await new RoomsService(prisma, new SessionService()).unlockOptionChance(
      host,
      "option-1",
    );

    expect(transaction.option.updateMany).toHaveBeenCalledWith({
      where: { id: "option-1", roomId: host.roomId },
      data: { chanceLocked: false },
    });
    expect(optionUpdate).not.toHaveBeenCalled();
    expect(roomUpdate).toHaveBeenCalled();
  });
});

describe("chances after slots come and go", () => {
  it("bring released slots onto the same scale when the mode changes", async () => {
    // A slot set aside with a weight below one percent comes back when repeats are on.
    const { prisma, optionUpdate } = createPrisma([
      { id: "a", weight: 0.04 },
      { id: "b", weight: 2 },
      { id: "c", weight: 98 },
    ]);

    await new RoomsService(prisma, new SessionService()).updateSelectionMode(
      host,
      "REPEAT",
    );

    expect(optionUpdate).toHaveBeenCalledWith({
      where: { id: "a" },
      data: { weight: 1 },
    });
  });

  it("add up to 100 again after a slot is removed", async () => {
    const { prisma, optionUpdate } = createPrisma([
      { id: "a", weight: 50 },
      { id: "c", weight: 20 },
    ]);

    await new RoomsService(prisma, new SessionService()).removeOption(host, "removed");

    expect(optionUpdate).toHaveBeenCalledWith({
      where: { id: "a" },
      data: { weight: 71.4 },
    });
    expect(optionUpdate).toHaveBeenCalledWith({
      where: { id: "c" },
      data: { weight: 28.6 },
    });
  });
});
