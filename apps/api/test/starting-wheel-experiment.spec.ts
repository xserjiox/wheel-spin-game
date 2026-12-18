import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { RoomsService } from "../src/modules/rooms/application/rooms.service";
import { createRoomSchema } from "../src/modules/rooms/contracts/room.contracts";
import { starterOptionsHash } from "../src/modules/rooms/domain/starting-wheel-experiment";
import type { PrismaService } from "../src/shared/database/prisma.service";
import { SessionService } from "../src/shared/security/session.service";

const starterWheels = {
  standard: ["Pizza", "Sushi", "Burgers", "Pasta", "Salad"],
  blank: ["Option 1", "Option 2", "Option 3", "Option 4", "Option 5"],
};

function createService() {
  const roomCreate = vi.fn().mockResolvedValue({
    participants: [
      { id: "host-id", roomId: "room-id", displayName: "Host", role: "HOST" },
    ],
  });
  const prisma = { room: { create: roomCreate } } as unknown as PrismaService;
  const service = new RoomsService(prisma, new SessionService());
  vi.spyOn(service, "getState").mockResolvedValue(
    {} as Awaited<ReturnType<RoomsService["getState"]>>,
  );
  return { service, roomCreate };
}

async function createRoom(body: Record<string, unknown>) {
  const { service, roomCreate } = createService();
  await service.create(
    createRoomSchema.parse({ hostName: "Host", title: "Lunch", ...body }),
  );
  const data = roomCreate.mock.calls[0][0].data;
  return {
    storedExperiment: data.experiment,
    storedHash: data.starterOptionsHash,
    labels: data.options.create.map((option: { label: string }) => option.label),
  };
}

describe("starting wheel after the A/B test", () => {
  it("starts every room with the options the client sends", async () => {
    const room = await createRoom({ options: ["Tea", "Coffee"] });
    expect(room).toEqual({
      storedExperiment: undefined,
      storedHash: starterOptionsHash(["Tea", "Coffee"]),
      labels: ["Tea", "Coffee"],
    });
  });

  it("gives a page opened before the update the standard wheel", async () => {
    const room = await createRoom({ starterWheels });
    expect(room.labels).toEqual(starterWheels.standard);
    expect(room.storedHash).toBe(starterOptionsHash(starterWheels.standard));
  });

  it("remembers the starting set for every room, templates included", async () => {
    const template = await createRoom({ options: ["Tea", "Coffee"], starterWheels });
    expect(template.labels).toEqual(["Tea", "Coffee"]);
    expect(template.storedHash).toBe(starterOptionsHash(["Tea", "Coffee"]));
  });

  // The weekly stats compare this hash with md5(string_agg(label, chr(10) ORDER BY position)).
  it("fingerprints labels the same way as the SQL in room-stats", () => {
    expect(starterOptionsHash(["Пицца", "Суши"])).toBe(
      createHash("md5").update("Пицца\nСуши", "utf8").digest("hex"),
    );
    expect(starterOptionsHash(["Пицца", "Суши"])).not.toBe(
      starterOptionsHash(["Суши", "Пицца"]),
    );
  });
});
