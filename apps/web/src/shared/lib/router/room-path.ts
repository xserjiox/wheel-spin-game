export function roomPath(code: string): string {
  return `/r/${encodeURIComponent(code.trim())}`;
}

// People often paste the whole invite link instead of the code; the code follows "/r/".
export function roomCodeFromInput(value: string): string {
  const input = value.trim();
  const fromLink = /(?:^|\/)r\/([^/?#\s]+)/.exec(input)?.[1];
  if (!fromLink) return input;
  try {
    return decodeURIComponent(fromLink);
  } catch {
    return fromLink;
  }
}
