// Mirrors the server's spin duration limits (5 to 120 seconds).
export const MIN_DURATION_SECONDS = 5;
export const MAX_DURATION_SECONDS = 120;

export function isValidSpinDuration(duration: string): boolean {
  const seconds = Number(duration);
  return (
    /^\d+$/.test(duration) &&
    Number.isInteger(seconds) &&
    seconds >= MIN_DURATION_SECONDS &&
    seconds <= MAX_DURATION_SECONDS
  );
}
