import { MAX_PARTICIPANTS } from "../../../shared/config/room.config";

export const MAX_DISPLAY_NAME_LENGTH = 32;

// Names are stored trimmed, with inner whitespace collapsed to single spaces.
export function cleanDisplayName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

export function normalizeDisplayName(name: string): string {
  return cleanDisplayName(name).toLocaleLowerCase("ru");
}

// Cuts by UTF-16 length, the unit the request limits count, without splitting an emoji.
function truncateDisplayName(name: string, maxLength: number): string {
  let result = "";
  for (const character of name) {
    if (result.length + character.length > maxLength) break;
    result += character;
  }
  return result.trimEnd();
}

export function assignAvailableName(
  base: string,
  normalizedNames: string[],
  maxParticipants = MAX_PARTICIPANTS,
  maxLength = MAX_DISPLAY_NAME_LENGTH,
): string {
  const cleanBase = cleanDisplayName(base);
  const taken = new Set(normalizedNames);
  if (!taken.has(normalizeDisplayName(cleanBase))) return cleanBase;
  // The suffix replaces the end of a long name, so "Alex 2" never outgrows the name limit.
  const withSuffix = (suffix: string) =>
    `${truncateDisplayName(cleanBase, maxLength - suffix.length - 1)} ${suffix}`;
  for (let suffix = 2; suffix <= maxParticipants + 1; suffix += 1) {
    const candidate = withSuffix(String(suffix));
    if (!taken.has(normalizeDisplayName(candidate))) return candidate;
  }
  return withSuffix(Date.now().toString().slice(-3));
}
