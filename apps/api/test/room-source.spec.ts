import { describe, expect, it, vi } from "vitest";
import { RoomsService } from "../src/modules/rooms/application/rooms.service";
import { createRoomSchema } from "../src/modules/rooms/contracts/room.contracts";
import { roomPassTokens, roomSourceFor } from "../src/modules/rooms/domain/room-source";
import type { PrismaService } from "../src/shared/database/prisma.service";
import { SessionService } from "../src/shared/security/session.service";

function createService(knownRoles: Array<"HOST" | "GUEST"> = []) {
  const roomCreate = vi.fn().mockResolvedValue({
    participants: [
      { id: "host-id", roomId: "room-id", displayName: "Host", role: "HOST" },
    ],
  });
  const findMany = vi.fn().mockResolvedValue(knownRoles.map((role) => ({ role })));
  const prisma = {
    room: { create: roomCreate },
    participant: { findMany },
  } as unknown as PrismaService;
  const sessions = new SessionService();
  const service = new RoomsService(prisma, sessions);
  vi.spyOn(service, "getState").mockResolvedValue(
    {} as Awaited<ReturnType<RoomsService["getState"]>>,
  );
  return { service, roomCreate, findMany, sessions };
}

const body = { hostName: "Host", title: "Lunch", options: ["Tea", "Coffee"] };

describe("room source", () => {
  it("reads only GatherWheel room passes from the cookies", () => {
    expect(
      roomPassTokens({
        gatherwheel_session_ab7xk2pq: "one",
        gatherwheel_session_cd8ym3qr: "",
        _ga: "GA1.1.1",
        other: "x",
      }),
    ).toEqual(["one"]);
    expect(roomPassTokens(undefined)).toEqual([]);
    const many = Object.fromEntries(
      Array.from({ length: 30 }, (_, index) => [`gatherwheel_session_${index}`, "t"]),
    );
    expect(roomPassTokens(many)).toHaveLength(20);
  });

  it("puts the guest button first, then hosting, then guest passes", () => {
    expect(
      roomSourceFor({ fromGuestCta: true, passCount: 2, knownRoles: ["HOST"] }),
    ).toBe("guest_cta");
    expect(
      roomSourceFor({
        fromGuestCta: false,
        passCount: 2,
        knownRoles: ["GUEST", "HOST"],
      }),
    ).toBe("returning_host");
    expect(
      roomSourceFor({ fromGuestCta: false, passCount: 1, knownRoles: ["GUEST"] }),
    ).toBe("former_guest");
    expect(roomSourceFor({ fromGuestCta: false, passCount: 1, knownRoles: [] })).toBe(
      "returning",
    );
    expect(roomSourceFor({ fromGuestCta: false, passCount: 0, knownRoles: [] })).toBe(
      "new",
    );
  });

  it("stores only the category and the host's language with the room", async () => {
    const { service, roomCreate, findMany, sessions } = createService(["GUEST"]);
    const result = await service.create(
      createRoomSchema.parse({ ...body, locale: "es" }),
      ["earlier-pass"],
    );

    expect(result.source).toBe("former_guest");
    expect(findMany).toHaveBeenCalledWith({
      where: { sessionHash: { in: [sessions.hash("earlier-pass")] } },
      select: { role: true },
    });
    const data = roomCreate.mock.calls[0][0].data;
    expect(data.source).toBe("former_guest");
    expect(data.locale).toBe("es");
    expect(JSON.stringify(data)).not.toContain("earlier-pass");
  });

  it("does not look passes up for a new visitor or the guest button", async () => {
    const fresh = createService();
    expect((await fresh.service.create(createRoomSchema.parse(body))).source).toBe(
      "new",
    );
    expect(fresh.findMany).not.toHaveBeenCalled();

    const fromButton = createService(["HOST"]);
    const result = await fromButton.service.create(
      createRoomSchema.parse({ ...body, origin: "guest_cta" }),
      ["earlier-pass"],
    );
    expect(result.source).toBe("guest_cta");
    expect(fromButton.findMany).not.toHaveBeenCalled();
  });

  it("drops an unknown language or origin instead of refusing the room", () => {
    const parsed = createRoomSchema.parse({ ...body, locale: "xx", origin: "ad" });
    expect(parsed.locale).toBeUndefined();
    expect(parsed.origin).toBeUndefined();
  });
});
