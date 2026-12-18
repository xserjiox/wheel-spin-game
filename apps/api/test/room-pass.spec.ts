import { describe, expect, it, vi } from "vitest";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { RoomsService } from "../src/modules/rooms/application/rooms.service";
import type { JoinLimiterService } from "../src/modules/rooms/infrastructure/join-limiter.service";
import { RoomsController } from "../src/modules/rooms/presentation/http/rooms.controller";
import type { RoomsGateway } from "../src/modules/rooms/presentation/ws/rooms.gateway";
import { ROOM_TTL_MS } from "../src/shared/config/room.config";

function createController() {
  const rooms = {
    resolveCode: vi.fn(async (code: string) => code),
    authenticate: vi.fn().mockResolvedValue({ id: "participant-id", role: "HOST" }),
    getState: vi.fn().mockResolvedValue({ code: "AB7XK2PQ" }),
    create: vi.fn().mockResolvedValue({
      code: "CD8YM3QR",
      token: "new-pass",
      state: { code: "CD8YM3QR" },
      source: "returning_host",
    }),
  };
  const limiter = { assertCreateAllowed: vi.fn().mockResolvedValue(undefined) };
  const controller = new RoomsController(
    rooms as unknown as RoomsService,
    limiter as unknown as JoinLimiterService,
    {} as RoomsGateway,
  );
  const reply = { setCookie: vi.fn(), header: vi.fn() };
  return { controller, rooms, reply: reply as typeof reply & FastifyReply };
}

describe("room passes", () => {
  it("keeps rooms and passes for 14 days", () => {
    expect(ROOM_TTL_MS).toBe(14 * 24 * 60 * 60 * 1000);
  });

  it("renews the pass whenever the room is opened", async () => {
    const { controller, reply } = createController();
    const request = {
      cookies: { gatherwheel_session_ab7xk2pq: "host-pass" },
    } as unknown as FastifyRequest;

    await controller.state("AB7XK2PQ", request, reply);

    expect(reply.setCookie).toHaveBeenCalledWith(
      "gatherwheel_session_ab7xk2pq",
      "host-pass",
      expect.objectContaining({ maxAge: 14 * 24 * 60 * 60, httpOnly: true, path: "/" }),
    );
  });

  it("sends earlier passes to the source check and returns only the category", async () => {
    const { controller, rooms, reply } = createController();
    const request = {
      cookies: { gatherwheel_session_ab7xk2pq: "host-pass", _ga: "GA1.1.1" },
    } as unknown as FastifyRequest;

    const response = await controller.create(
      { hostName: "Host", title: "Lunch", options: ["Tea", "Coffee"] },
      "127.0.0.1",
      request,
      reply,
    );

    expect(rooms.create).toHaveBeenCalledWith(expect.anything(), ["host-pass"]);
    expect(response).toEqual({
      code: "CD8YM3QR",
      state: { code: "CD8YM3QR" },
      source: "returning_host",
    });
  });
});
