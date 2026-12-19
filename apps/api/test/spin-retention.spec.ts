import { describe, expect, it, vi } from "vitest";
import { RoomsService } from "../src/modules/rooms/application/rooms.service";
import type { PrismaService } from "../src/shared/database/prisma.service";
import { SessionService } from "../src/shared/security/session.service";

describe("spin retention", () => {
  it("keeps only the configured history after finishing a spin", async () => {
    const retained = Array.from({ length: 10 }, (_, index) => ({
      id: `spin-${index}`,
    }));
    const transaction = {
      $executeRaw: vi.fn().mockResolvedValue(1),
      room: {
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        findUnique: vi.fn().mockResolvedValue(null),
      },
      spin: {
        findUnique: vi.fn().mockResolvedValue(null),
        findMany: vi.fn().mockResolvedValue(retained),
        deleteMany: vi.fn().mockResolvedValue({ count: 3 }),
      },
    };
    const prisma = {
      $transaction: vi.fn((action: (client: typeof transaction) => Promise<boolean>) =>
        action(transaction),
      ),
    } as unknown as PrismaService;
    const service = new RoomsService(prisma, new SessionService());

    await expect(service.finishSpin("room-id", "active-spin")).resolves.toBe(true);
    expect(transaction.spin.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 10 }),
    );
    expect(transaction.spin.deleteMany).toHaveBeenCalledWith({
      where: {
        roomId: "room-id",
        id: { notIn: retained.map(({ id }) => id) },
      },
    });
  });

  it("counts a new spin day only for a finished spin", async () => {
    const transaction = {
      $executeRaw: vi.fn().mockResolvedValue(1),
      room: {
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
        findUnique: vi.fn().mockResolvedValue(null),
      },
      spin: {
        findUnique: vi.fn().mockResolvedValue(null),
        findMany: vi.fn().mockResolvedValue([]),
        deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      },
    };
    const prisma = {
      $transaction: vi.fn((action: (client: typeof transaction) => Promise<boolean>) =>
        action(transaction),
      ),
    } as unknown as PrismaService;
    const service = new RoomsService(prisma, new SessionService());

    // A spin that was already finished or canceled does not count.
    await expect(service.finishSpin("room-id", "old-spin")).resolves.toBe(false);
    expect(transaction.$executeRaw).not.toHaveBeenCalled();

    transaction.room.updateMany.mockResolvedValue({ count: 1 });
    await expect(service.finishSpin("room-id", "active-spin")).resolves.toBe(true);
    expect(transaction.$executeRaw).toHaveBeenCalledOnce();
    const [sql, roomId] = transaction.$executeRaw.mock.calls[0] as [
      TemplateStringsArray,
      string,
    ];
    expect(sql.join("?")).toContain('"spinDays" = "spinDays" + 1');
    expect(sql.join("?")).toContain('"lastSpinDay" IS DISTINCT FROM');
    expect(roomId).toBe("room-id");
  });
});
