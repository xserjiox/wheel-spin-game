export function roomPath(code: string): string {
  return `/r/${encodeURIComponent(code.trim())}`;
}

// People often paste the whole invite link instead of the code; the code follows "/r/".
// A code read aloud is often typed in groups ("K7MX 4QPA"); codes never contain spaces.
export function roomCodeFromInput(value: string): string {
  const input = value.trim();
  const fromLink = /(?:^|\/)r\/([^/?#\s]+)/.exec(input)?.[1];
  if (!fromLink) return input.replace(/\s+/g, "");
  try {
    return decodeURIComponent(fromLink);
  } catch {
    return fromLink;
  }
}
