import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

async function loadSpinLimits(nodeEnv: string) {
  vi.stubEnv("NODE_ENV", nodeEnv);
  const { spinDurationSchema, spinSchema } =
    await import("../src/modules/rooms/contracts/room.contracts");
  return (durationMs: number) => {
    const saved = spinDurationSchema.safeParse({ durationMs }).success;
    const started = spinSchema.safeParse({
      requestId: crypto.randomUUID(),
      durationMs,
    }).success;
    expect(started).toBe(saved);
    return saved;
  };
}

describe("spin duration limits", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("keeps the 3 second minimum in production", async () => {
    const accepts = await loadSpinLimits("production");

    expect(accepts(2_999)).toBe(false);
    expect(accepts(3_000)).toBe(true);
    expect(accepts(120_000)).toBe(true);
    expect(accepts(120_001)).toBe(false);
  });

  it("allows a 1 second spin outside production", async () => {
    const accepts = await loadSpinLimits("development");

    expect(accepts(999)).toBe(false);
    expect(accepts(1_000)).toBe(true);
    expect(accepts(120_001)).toBe(false);
  });
});
