// The holiday theme shows from mid-December until the Old New Year on January 14,
// both days included, in the person's own time zone.
const SEASON_START = { month: 12, day: 15 };
const SEASON_END = { month: 1, day: 14 };

export function isHolidaySeason(date: Date): boolean {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  if (month === SEASON_START.month) return day >= SEASON_START.day;
  if (month === SEASON_END.month) return day <= SEASON_END.day;
  return false;
}
