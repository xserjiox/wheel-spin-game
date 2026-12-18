// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  HOLIDAY_SNOW_STORAGE_KEY,
  readSnowPreference,
  writeSnowPreference,
} from "./snow-preference";

describe("snow preference", () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it("lets snow fall until the person turns it off", () => {
    expect(readSnowPreference(window.localStorage)).toBe(true);

    writeSnowPreference(window.localStorage, false);
    expect(window.localStorage.getItem(HOLIDAY_SNOW_STORAGE_KEY)).toBe("off");
    expect(readSnowPreference(window.localStorage)).toBe(false);

    writeSnowPreference(window.localStorage, true);
    expect(window.localStorage.getItem(HOLIDAY_SNOW_STORAGE_KEY)).toBe("on");
    expect(readSnowPreference(window.localStorage)).toBe(true);
  });

  it("falls back to snow when storage is blocked", () => {
    const blocked = {
      getItem: vi.fn(() => {
        throw new Error("blocked");
      }),
      setItem: vi.fn(() => {
        throw new Error("blocked");
      }),
    } as unknown as Storage;

    expect(readSnowPreference(blocked)).toBe(true);
    expect(() => writeSnowPreference(blocked, false)).not.toThrow();
  });
});
