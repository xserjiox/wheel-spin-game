// Matches the title the server renders for a room link, so the tab does not change after load.
export function roomDocumentTitle(roomTitle: string): string {
  return `${roomTitle} | GatherWheel`;
}
