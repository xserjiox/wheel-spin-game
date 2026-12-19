import { describe, expect, it } from "vitest";
import { createFlakes, flakePosition, snowFallHeight } from "./snow-field";

describe("snow field", () => {
  it("creates the same flakes for the same screen and scales their number with it", () => {
    expect(createFlakes(390, 844)).toEqual(createFlakes(390, 844));
    expect(createFlakes(390, 664)).toHaveLength(28);
    expect(createFlakes(1280, 960)).toHaveLength(77);
    expect(createFlakes(3840, 2160)).toHaveLength(90);
  });

  it.each([
    [390, 664, 19, 9],
    [1280, 800, 45, 19],
    [1920, 1080, 63, 27],
  ])("makes seven flakes of ten crystals at %ix%i", (width, height, crystals, dots) => {
    const flakes = createFlakes(width, height);
    expect(flakes.filter((flake) => flake.crystal)).toHaveLength(crystals);
    expect(flakes.filter((flake) => !flake.crystal)).toHaveLength(dots);
  });

  it("keeps dots small and crystals large enough to show their arms", () => {
    for (const flake of createFlakes(1920, 1080)) {
      if (flake.crystal) expect(flake.size).toBeGreaterThanOrEqual(6.5);
      else expect(flake.size).toBeLessThanOrEqual(2);
    }
  });

  it("keeps the first flakes when only the screen size changes", () => {
    const small = createFlakes(390, 664);
    const large = createFlakes(1280, 960);
    expect(large.slice(0, small.length)).toEqual(small);
  });

  it("measures the fall by the screen, not by the browser window", () => {
    expect(snowFallHeight(664, 844)).toBe(844);
    expect(snowFallHeight(745, 844)).toBe(844);
    // A window taller than the reported screen (zoomed out) still gets full snow.
    expect(snowFallHeight(1200, 1080)).toBe(1200);
    expect(snowFallHeight(700, 0)).toBe(700);
  });

  it("does not move flakes when the address bar hides on a phone", () => {
    const flakes = createFlakes(390, 664);
    const screenHeight = 844;
    const before = flakes.map((flake) =>
      flakePosition(flake, 90, 390, snowFallHeight(664, screenHeight)),
    );
    const after = flakes.map((flake) =>
      flakePosition(flake, 90, 390, snowFallHeight(745, screenHeight)),
    );
    expect(after).toEqual(before);
  });

  it("lets every flake fall through the whole height and start again at the top", () => {
    const [flake] = createFlakes(390, 844);
    const fall = 844;
    const travel = fall + 40;
    const loop = travel / flake.speed;
    const start = flakePosition(flake, 3, 390, fall);
    const later = flakePosition(flake, 3 + loop, 390, fall);
    expect(later.y).toBeCloseTo(start.y, 6);
    for (let second = 0; second < loop; second += loop / 20) {
      const { y } = flakePosition(flake, second, 390, fall);
      expect(y).toBeGreaterThanOrEqual(-20);
      expect(y).toBeLessThan(fall + 20);
    }
  });
});
