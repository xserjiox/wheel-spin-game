import { createHash } from "node:crypto";

// The starting-wheel A/B test ended in December 2026: every room now starts with the
// options the client sends. The fingerprint stays, so stats still count unchanged wheels.

// Must stay identical to the SQL in room-stats.ts:
// md5(string_agg(option.label, chr(10) ORDER BY option.position)).
export function starterOptionsHash(labels: string[]): string {
  return createHash("md5").update(labels.join("\n"), "utf8").digest("hex");
}
