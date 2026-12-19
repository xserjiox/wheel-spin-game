export type Flake = {
  x: number;
  y: number;
  crystal: boolean;
  // Radius in CSS pixels.
  size: number;
  speed: number;
  sway: number;
  swayRate: number;
  phase: number;
  spin: number;
  alpha: number;
};

// Seven flakes of every ten are crystals, the rest are small dots. Counted, not random,
// so a phone with few flakes gets the same mix; the step of 7 spreads them evenly.
function isCrystal(index: number): boolean {
  return (index * 7) % 10 < 7;
}

// The same flakes for the same screen width, so a resize does not reshuffle the snow.
export function createFlakes(width: number, height: number): Flake[] {
  let seed = 20261231;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const count = Math.round(Math.min(90, Math.max(28, (width * height) / 16000)));
  return Array.from({ length: count }, (_, index) => {
    const depth = random();
    const crystal = isCrystal(index);
    return {
      x: random(),
      y: random(),
      crystal,
      // Below 6.5 the arms of a crystal run together and it looks like a circle.
      size: crystal ? 6.5 + depth * 3 : 1.5 + depth * 0.5,
      speed: 14 + depth * 40,
      sway: 6 + depth * 18,
      swayRate: 0.3 + random() * 0.5,
      phase: random() * Math.PI * 2,
      spin: (random() - 0.5) * 0.8,
      alpha: 0.55 + depth * 0.45,
    };
  });
}

// How far a flake falls before it starts again at the top. Phone browsers change the
// window height while the address bar hides or shows; the screen height does not
// change, so flakes keep their places.
export function snowFallHeight(viewportHeight: number, screenHeight: number): number {
  return Math.max(viewportHeight, screenHeight || 0);
}

const TOP_MARGIN = 20;

// Positions are a function of time, so frames skipped in a hidden tab cost nothing.
export function flakePosition(
  flake: Flake,
  seconds: number,
  width: number,
  fallHeight: number,
): { x: number; y: number; rotation: number } {
  const travel = fallHeight + TOP_MARGIN * 2;
  return {
    x: flake.x * width + Math.sin(seconds * flake.swayRate + flake.phase) * flake.sway,
    y: ((flake.y * travel + flake.speed * seconds) % travel) - TOP_MARGIN,
    rotation: flake.phase + seconds * flake.spin,
  };
}
