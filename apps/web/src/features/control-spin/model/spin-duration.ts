// Mirrors the server's spin duration limits (3 to 120 seconds). Outside production
// builds a 1 second spin is allowed too, to keep manual checks quick.
export const MIN_DURATION_SECONDS = import.meta.env.PROD ? 3 : 1;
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
