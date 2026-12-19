import { describe, expect, it } from "vitest";
import { GARLAND_COLOR_COUNT, layoutGarland } from "./garland-layout";

describe("layoutGarland", () => {
  it("spreads two bulbs per span across a desktop window", () => {
    const layout = layoutGarland(1232);

    expect(layout.height).toBe(34);
    expect(layout.scale).toBe(1);
    expect(layout.bulbs).toHaveLength(26);
    expect(layout.wire.startsWith("M0 1 Q")).toBe(true);
    for (const bulb of layout.bulbs) {
      expect(bulb.x).toBeGreaterThan(0);
      expect(bulb.x).toBeLessThan(1232);
      // Bulbs hang from the sagging wire, never above its hooks or below its lowest point.
      expect(bulb.y).toBeGreaterThan(1);
      expect(bulb.y).toBeLessThanOrEqual(21);
    }
  });

  it("uses every wheel colour and three alternating light groups", () => {
    const { bulbs } = layoutGarland(1232);

    expect(new Set(bulbs.map((bulb) => bulb.colorIndex)).size).toBe(
      GARLAND_COLOR_COUNT,
    );
    expect(bulbs.slice(0, 4).map((bulb) => bulb.delaySeconds)).toEqual([
      0, -0.8, -1.6, 0,
    ]);
  });

  it("makes the lights smaller and denser on a phone", () => {
    const layout = layoutGarland(342);

    expect(layout.height).toBe(26);
    expect(layout.scale).toBeLessThan(1);
    expect(layout.bulbs).toHaveLength(12);
  });

  it("adds bulbs on a wide window instead of stretching the spans", () => {
    const layout = layoutGarland(1920);

    expect(layout.bulbs).toHaveLength(42);
    expect(layout.scale).toBe(1);
    // The last bulb hangs close to the right edge, so the string does not end early.
    expect(layout.bulbs.at(-1)?.x).toBeGreaterThan(1880);
    expect(layout.wire.endsWith("1920 1")).toBe(true);
  });

  it("switches to the phone size at the same width as the styles", () => {
    expect(layoutGarland(600).height).toBe(26);
    expect(layoutGarland(601).height).toBe(34);
  });

  it("keeps at least two spans on a very narrow window", () => {
    expect(layoutGarland(80).bulbs).toHaveLength(4);
  });
});
