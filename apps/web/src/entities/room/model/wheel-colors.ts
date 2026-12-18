// Matches the seven .color-N classes and the canvas palette in Wheel.
export const WHEEL_COLOR_COUNT = 7;

type PositionedOption = { id: string; position: number };

function freeColor(start: number, taken: ReadonlySet<number>): number {
  for (let step = 1; step <= WHEEL_COLOR_COUNT; step += 1) {
    const candidate = (start + step) % WHEEL_COLOR_COUNT;
    if (!taken.has(candidate)) return candidate;
  }
  return start;
}

// Each slot keeps the colour of its place in the full list, so the wheel matches the
// list and colours do not shift when a slot rests in no-repeat mode. A sector only
// changes colour when it would touch a neighbour of the same colour, including the
// last sector, which touches the first one.
export function getWheelColorIndexes(
  sectors: readonly PositionedOption[],
): Map<string, number> {
  const colors = sectors.map(
    (sector) =>
      ((sector.position % WHEEL_COLOR_COUNT) + WHEEL_COLOR_COUNT) % WHEEL_COLOR_COUNT,
  );
  for (let index = 1; index < colors.length; index += 1) {
    const isLast = index === colors.length - 1;
    const neighbours = new Set([colors[index - 1]]);
    if (isLast) neighbours.add(colors[0]);
    if (!neighbours.has(colors[index])) continue;
    // Avoiding the next sector's colour too keeps one change from causing another.
    if (!isLast) neighbours.add(colors[index + 1]);
    colors[index] = freeColor(colors[index], neighbours);
  }
  return new Map(sectors.map((sector, index) => [sector.id, colors[index]]));
}
