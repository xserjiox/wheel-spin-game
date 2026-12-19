import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("spin duration limits", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("keeps the 3 second minimum in production", async () => {
    vi.stubEnv("PROD", true);
    const { isValidSpinDuration } = await import("./spin-duration");

    expect(isValidSpinDuration("2")).toBe(false);
    expect(isValidSpinDuration("3")).toBe(true);
    expect(isValidSpinDuration("120")).toBe(true);
    expect(isValidSpinDuration("121")).toBe(false);
  });

  it("allows a 1 second spin outside production", async () => {
    vi.stubEnv("PROD", false);
    const { isValidSpinDuration } = await import("./spin-duration");

    expect(isValidSpinDuration("0")).toBe(false);
    expect(isValidSpinDuration("1")).toBe(true);
    expect(isValidSpinDuration("1.5")).toBe(false);
    expect(isValidSpinDuration("121")).toBe(false);
  });
});
