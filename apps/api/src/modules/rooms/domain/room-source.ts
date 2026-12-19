import { SESSION_COOKIE_PREFIX } from "../../../shared/config/room.config";

// Where a new room comes from. Only this category is stored, never the earlier rooms.
//   guest_cta       the "Create your own wheel" button a guest saw in someone's room
//   returning_host  the browser still holds a pass of a host in an existing room
//   former_guest    the browser holds passes of guests only
//   returning       the browser holds room passes, but those rooms are already gone
//   new             no room passes at all
export const ROOM_SOURCES = [
  "new",
  "returning",
  "returning_host",
  "former_guest",
  "guest_cta",
] as const;
export type RoomSource = (typeof ROOM_SOURCES)[number];

// More passes than this are not looked up: one is enough to tell the category.
const MAX_CHECKED_PASSES = 20;

export function roomPassTokens(
  cookies: Record<string, string | undefined> | undefined,
): string[] {
  return Object.entries(cookies ?? {})
    .filter(([name, value]) => name.startsWith(SESSION_COOKIE_PREFIX) && Boolean(value))
    .map(([, value]) => value as string)
    .slice(0, MAX_CHECKED_PASSES);
}

export function roomSourceFor({
  fromGuestCta,
  passCount,
  knownRoles,
}: {
  fromGuestCta: boolean;
  passCount: number;
  knownRoles: Array<"HOST" | "GUEST">;
}): RoomSource {
  if (fromGuestCta) return "guest_cta";
  if (knownRoles.includes("HOST")) return "returning_host";
  if (knownRoles.includes("GUEST")) return "former_guest";
  return passCount > 0 ? "returning" : "new";
}
