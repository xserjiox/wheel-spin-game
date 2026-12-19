// The home page reads this marker and the server stores the room source as guest_cta.
export const GUEST_CTA_QUERY = "from=guest";

export function isGuestCtaSearch(search: string): boolean {
  return new URLSearchParams(search).get("from") === "guest";
}
