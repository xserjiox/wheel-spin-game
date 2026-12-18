import { describe, expect, it, vi } from "vitest";
import { RoomsService } from "../src/modules/rooms/application/rooms.service";
import type { PrismaService } from "../src/shared/database/prisma.service";
import { SessionService } from "../src/shared/security/session.service";

function createService(codes: string[]) {
  const findUnique = vi.fn(({ where }: { where: { code: string } }) =>
    Promise.resolve(codes.includes(where.code) ? { code: where.code } : null),
  );
  const findMany = vi.fn(({ where }: { where: { code: { equals: string } } }) =>
    Promise.resolve(
      codes
        .filter((code) => code.toLowerCase() === where.code.equals.toLowerCase())
        .map((code) => ({ code })),
    ),
  );
  const prisma = { room: { findUnique, findMany } } as unknown as PrismaService;
  return { service: new RoomsService(prisma, new SessionService()), findMany };
}

describe("room codes", () => {
  it("keeps an exact match without a case-insensitive lookup", async () => {
    const { service, findMany } = createService(["SdVA9LxC"]);

    await expect(service.resolveCode("SdVA9LxC")).resolves.toBe("SdVA9LxC");
    expect(findMany).not.toHaveBeenCalled();
  });

  it("finds a room when the code is typed in another case", async () => {
    const { service, findMany } = createService(["SdVA9LxC"]);

    await expect(service.resolveCode("sdva9lxc")).resolves.toBe("SdVA9LxC");
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { code: { equals: "sdva9lxc", mode: "insensitive" } },
      }),
    );
  });

  it("does not guess between rooms whose codes differ only in case", async () => {
    const { service } = createService(["AbCd2345", "aBcD2345"]);

    await expect(service.resolveCode("ABCD2345")).resolves.toBe("ABCD2345");
  });

  it("creates codes in one case without look-alike characters", () => {
    const service = new RoomsService({} as PrismaService, new SessionService());
    const generate = (
      service as unknown as { generateCode: () => string }
    ).generateCode.bind(service);

    for (let attempt = 0; attempt < 200; attempt += 1) {
      expect(generate()).toMatch(/^[2-9A-HJ-NP-Z]{8}$/);
    }
  });
});
