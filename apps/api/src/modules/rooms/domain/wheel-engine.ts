import { randomInt } from "node:crypto";

const WEIGHT_SCALE = 100;
const CHANCE_SCALE = 10;
const TOTAL_CHANCE_UNITS = 100 * CHANCE_SCALE;
const MIN_CHANCE_UNITS = 1 * CHANCE_SCALE;

export type WeightedOption = {
  id: string;
  weight: number;
};

function allocateChanceUnits(
  options: WeightedOption[],
  totalUnits: number,
): Map<string, number> {
  const minimumTotal = options.length * MIN_CHANCE_UNITS;
  if (totalUnits < minimumTotal) {
    throw new RangeError("Not enough chance remains for the minimum allocation");
  }

  const weights = options.map((option) => Math.max(0, option.weight));
  const exactAllocations = Array<number>(options.length).fill(0);
  let pendingIndexes = options.map((_, index) => index);
  let availableUnits = totalUnits;

  while (pendingIndexes.length > 0) {
    const pendingWeight = pendingIndexes.reduce(
      (total, index) => total + weights[index],
      0,
    );
    if (pendingWeight === 0) {
      const equalUnits = availableUnits / pendingIndexes.length;
      pendingIndexes.forEach((index) => {
        exactAllocations[index] = equalUnits;
      });
      break;
    }

    const scale = availableUnits / pendingWeight;
    const constrainedIndexes = pendingIndexes.filter(
      (index) => weights[index] * scale < MIN_CHANCE_UNITS,
    );
    if (constrainedIndexes.length === 0) {
      pendingIndexes.forEach((index) => {
        exactAllocations[index] = weights[index] * scale;
      });
      break;
    }

    constrainedIndexes.forEach((index) => {
      exactAllocations[index] = MIN_CHANCE_UNITS;
      availableUnits -= MIN_CHANCE_UNITS;
    });
    const constrained = new Set(constrainedIndexes);
    pendingIndexes = pendingIndexes.filter((index) => !constrained.has(index));
  }

  const allocations = options.map((option, index) => {
    const units = Math.floor(exactAllocations[index]);
    return {
      id: option.id,
      index,
      units,
      remainder: exactAllocations[index] - units,
    };
  });
  let remainingUnits =
    totalUnits - allocations.reduce((total, item) => total + item.units, 0);

  allocations
    .slice()
    .sort((left, right) => right.remainder - left.remainder || left.index - right.index)
    .forEach((item) => {
      if (remainingUnits <= 0) return;
      allocations[item.index].units += 1;
      remainingUnits -= 1;
    });

  return new Map(allocations.map((item) => [item.id, item.units]));
}

export function normalizeChanceWeights(options: WeightedOption[]): WeightedOption[] {
  if (options.length === 0) return [];
  const unitsById = allocateChanceUnits(options, TOTAL_CHANCE_UNITS);

  return options.map((option) => ({
    id: option.id,
    weight: unitsById.get(option.id)! / CHANCE_SCALE,
  }));
}

export function redistributeChanceWeights(
  options: WeightedOption[],
  targetId: string,
  targetChance: number,
): WeightedOption[] {
  if (options.length < 2) {
    throw new RangeError("At least two options are required");
  }

  const targetIndex = options.findIndex((option) => option.id === targetId);
  if (targetIndex === -1) throw new RangeError("Target option was not found");

  const targetUnits = Math.round(targetChance * CHANCE_SCALE);
  const otherCount = options.length - 1;
  const maximumTargetUnits = TOTAL_CHANCE_UNITS - otherCount * MIN_CHANCE_UNITS;
  if (targetUnits < MIN_CHANCE_UNITS || targetUnits > maximumTargetUnits) {
    throw new RangeError("Chance is outside the available range");
  }

  const otherOptions = options.filter((_, index) => index !== targetIndex);
  const weightsById = allocateChanceUnits(
    otherOptions,
    TOTAL_CHANCE_UNITS - targetUnits,
  );
  weightsById.set(targetId, targetUnits);

  return options.map((option) => ({
    id: option.id,
    weight: weightsById.get(option.id)! / CHANCE_SCALE,
  }));
}

// Stored chances have one decimal, so 33.3 / 33.3 / 33.4 still counts as an even split.
// The extra half step also covers rooms whose chances no longer add up to exactly 100.
const EVEN_SPREAD_UNITS = 1.5;

function hasEvenChances(options: WeightedOption[]): boolean {
  if (options.length < 2) return true;
  const weights = options.map((option) => option.weight);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (!(total > 0)) return true;
  const spread = Math.max(...weights) - Math.min(...weights);
  return spread / total <= EVEN_SPREAD_UNITS / TOTAL_CHANCE_UNITS;
}

// Equal weights give every slot exactly the same share, without rounding leftovers.
export function equalChanceWeights(options: WeightedOption[]): WeightedOption[] {
  return options.map((option) => ({ id: option.id, weight: 1 }));
}

// A new slot gets the same share as an average slot. An even wheel stays even, and a
// tuned wheel keeps the proportions the host set between the older slots.
export function addOptionWithEqualChance(
  options: WeightedOption[],
  newOptionId: string,
): WeightedOption[] {
  const existing = options.filter((option) => option.id !== newOptionId);
  if (hasEvenChances(existing)) return equalChanceWeights(options);
  return redistributeChanceWeights(options, newOptionId, 100 / options.length);
}

// Stored weights have two decimals (Decimal(7, 2)) and must stay positive to be spun.
const MIN_STORED_WEIGHT = 0.01;
const MAX_STORED_WEIGHT = 99_999.99;

// Set-aside slots in no-repeat mode keep their weight from before they won. When the
// active slots are rescaled (a chance edit, a new slot, a normalization), set-aside
// slots follow by the same factor, so a returning slot gets back the share it had.
// The factor comes from the reference slots: the ones whose proportions the change kept.
export function scaleSetAsideWeights(
  setAside: WeightedOption[],
  reference: WeightedOption[],
  after: WeightedOption[],
): WeightedOption[] {
  const afterById = new Map(after.map((option) => [option.id, option.weight]));
  const kept = reference.filter((option) => afterById.has(option.id));
  const beforeTotal = kept.reduce((total, option) => total + option.weight, 0);
  const afterTotal = kept.reduce(
    (total, option) => total + afterById.get(option.id)!,
    0,
  );
  if (!(beforeTotal > 0) || !(afterTotal > 0)) return setAside;

  const factor = afterTotal / beforeTotal;
  if (!Number.isFinite(factor) || Math.abs(factor - 1) < 1e-9) return setAside;
  return setAside.map((option) => ({
    id: option.id,
    weight: Math.min(
      MAX_STORED_WEIGHT,
      Math.max(MIN_STORED_WEIGHT, Math.round(option.weight * factor * 100) / 100),
    ),
  }));
}

function toWeightUnits(weight: number): number {
  if (!Number.isFinite(weight) || weight <= 0) {
    throw new RangeError("Option weights must be positive finite numbers");
  }
  return Math.max(1, Math.round(weight * WEIGHT_SCALE));
}

export function selectWeightedIndex(
  weights: number[],
  pickInteger: (maxExclusive: number) => number = randomInt,
): number {
  if (weights.length === 0) throw new RangeError("At least one weight is required");
  const units = weights.map(toWeightUnits);
  const totalUnits = units.reduce((total, weight) => total + weight, 0);
  let cursor = pickInteger(totalUnits);

  for (let index = 0; index < units.length; index += 1) {
    cursor -= units[index];
    if (cursor < 0) return index;
  }

  return units.length - 1;
}

export function calculateFinalRotation(input: {
  optionWeights: number[];
  winnerIndex: number;
  currentRotation: number;
  durationMs: number;
}): number {
  if (input.winnerIndex < 0 || input.winnerIndex >= input.optionWeights.length) {
    throw new RangeError("Winner index is outside the available options");
  }
  const units = input.optionWeights.map(toWeightUnits);
  const totalUnits = units.reduce((total, weight) => total + weight, 0);
  const precedingUnits = units
    .slice(0, input.winnerIndex)
    .reduce((total, weight) => total + weight, 0);
  const winnerCenterDegrees =
    ((precedingUnits + units[input.winnerIndex] / 2) / totalUnits) * 360;
  const targetMod = ((-winnerCenterDegrees % 360) + 360) % 360;
  const currentMod = ((input.currentRotation % 360) + 360) % 360;
  const alignment = (targetMod - currentMod + 360) % 360;
  const turns = Math.max(5, Math.ceil((input.durationMs / 1000) * 0.65));
  return input.currentRotation + turns * 360 + alignment;
}
