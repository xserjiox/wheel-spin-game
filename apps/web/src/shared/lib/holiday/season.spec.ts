import { describe, expect, it } from "vitest";
import { isHolidaySeason } from "./season";

describe("isHolidaySeason", () => {
  it.each([
    [new Date(2026, 11, 14, 23, 59), false],
    [new Date(2026, 11, 15, 0, 0), true],
    [new Date(2026, 11, 31, 23, 59), true],
    [new Date(2027, 0, 1, 0, 0), true],
    [new Date(2027, 0, 14, 23, 59), true],
    [new Date(2027, 0, 15, 0, 0), false],
    [new Date(2027, 5, 15), false],
    [new Date(2026, 10, 30), false],
    [new Date(2027, 1, 1), false],
  ])("%s is in season: %s", (date, expected) => {
    expect(isHolidaySeason(date)).toBe(expected);
  });
});
