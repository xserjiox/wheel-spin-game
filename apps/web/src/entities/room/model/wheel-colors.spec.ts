import { describe, expect, it } from "vitest";
import { getWheelColorIndexes } from "./wheel-colors";

const sectors = (positions: number[]) =>
  positions.map((position) => ({ id: `option-${position}`, position }));

function neighbourColors(positions: number[]) {
  const colors = [...getWheelColorIndexes(sectors(positions)).values()];
  return colors.map((color, index) => [color, colors[(index + 1) % colors.length]]);
}

describe("wheel colours", () => {
  it("keeps the colour of each slot's place in the list", () => {
    expect([...getWheelColorIndexes(sectors([0, 1, 2, 3, 4])).values()]).toEqual([
      0, 1, 2, 3, 4,
    ]);
  });

  it.each([8, 15, 22, 99, 100])(
    "never gives touching sectors the same colour with %i slots",
    (count) => {
      const pairs = neighbourColors(Array.from({ length: count }, (_, index) => index));
      for (const [color, next] of pairs) expect(color).not.toBe(next);
    },
  );

  it("does not shift the colours of the remaining slots when one rests", () => {
    const all = getWheelColorIndexes(sectors([0, 1, 2, 3, 4, 5, 6, 7]));
    const withoutThird = getWheelColorIndexes(sectors([0, 1, 3, 4, 5, 6, 7]));

    for (const position of [0, 1, 3, 4, 5, 6]) {
      expect(withoutThird.get(`option-${position}`)).toBe(
        all.get(`option-${position}`),
      );
    }
  });

  it("separates slots that become neighbours after several rest", () => {
    const pairs = neighbourColors([0, 7, 14]);
    for (const [color, next] of pairs) expect(color).not.toBe(next);
  });
});
