export const ROOM_TTL_MS = 14 * 24 * 60 * 60 * 1000;
// A room pass lives as long as an idle room and is renewed whenever the room is opened.
export const SESSION_COOKIE_MAX_AGE_SECONDS = ROOM_TTL_MS / 1000;
export const MAX_PARTICIPANTS = 100;
export const MAX_OPTIONS = 100;
export const MAX_PENDING_PROPOSALS = 10;
export const HISTORY_LIMIT = 10;
export const SESSION_COOKIE_PREFIX = "gatherwheel_session_";
export const DEFAULT_OPTIONS = ["Пицца", "Суши", "Бургеры", "Паста", "Салат"];
// The site languages; a room keeps the host's one for the link preview in messengers.
export const ROOM_LOCALES = [
  "en",
  "ru",
  "uk",
  "de",
  "zh",
  "zh-Hant",
  "es",
  "pt",
  "ja",
  "vi",
  "ms",
] as const;
export type RoomLocale = (typeof ROOM_LOCALES)[number];

export function roomCookieName(code: string): string {
  return `${SESSION_COOKIE_PREFIX}${code.toLowerCase()}`;
}
