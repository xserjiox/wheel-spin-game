export type GarlandBulb = {
  x: number;
  y: number;
  // Bulbs follow the slope of the wire a little, like clip-on lights.
  angle: number;
  colorIndex: number;
  // Three groups light up in turn, which reads as a slow running wave.
  delaySeconds: number;
};

export type GarlandLayout = {
  height: number;
  wire: string;
  bulbs: GarlandBulb[];
  scale: number;
};

export const GARLAND_COLOR_COUNT = 7;
// Matches the 2.4 s animation in holiday.css: each of the three groups starts a third later.
const GROUP_STEP_SECONDS = 0.8;

// Phones get shorter spans and smaller bulbs, up to the same width as in holiday.css.
const COMPACT_WIDTH = 600;

export function layoutGarland(width: number): GarlandLayout {
  const compact = width <= COMPACT_WIDTH;
  const height = compact ? 26 : 34;
  const spanTarget = compact ? 62 : 92;
  const sag = compact ? 7 : 10;
  const spans = Math.max(2, Math.round(width / spanTarget));
  const step = width / spans;
  const low = 1 + sag * 2;
  const round = (value: number) => Math.round(value * 10) / 10;

  let wire = "M0 1";
  const bulbs: GarlandBulb[] = [];
  for (let span = 0; span < spans; span += 1) {
    const x0 = span * step;
    const x1 = x0 + step;
    const cx = x0 + step / 2;
    wire += ` Q${round(cx)} ${low} ${round(x1)} 1`;
    for (const t of [0.3, 0.7]) {
      const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t ** 2 * x1;
      const y = (1 - t) ** 2 * 1 + 2 * (1 - t) * t * low + t ** 2 * 1;
      const dx = 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx);
      const dy = 2 * (1 - t) * (low - 1) + 2 * t * (1 - low);
      const index = bulbs.length;
      bulbs.push({
        x: round(x),
        y: round(y),
        angle: round(((Math.atan2(dy, dx) * 180) / Math.PI) * 0.7),
        colorIndex: index % GARLAND_COLOR_COUNT,
        delaySeconds: 0 - (index % 3) * GROUP_STEP_SECONDS,
      });
    }
  }

  return { height, wire, bulbs, scale: compact ? 0.78 : 1 };
}
