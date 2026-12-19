import type {
  WeeklyExperimentStats,
  WeeklyRoomStats,
  WeeklySourceStats,
} from "../shared/database/room-stats";

function percent(part: number, total: number): string {
  return total > 0 ? `${Math.round((part / total) * 100)}%` : "-";
}

function countWithShare(part: number, total: number): string {
  return `${part} (${percent(part, total)})`;
}

export function readableWeekRow(row: WeeklyRoomStats) {
  return {
    week: row.week,
    rooms: row.rooms,
    withGuests: percent(row.roomsWithGuests, row.rooms),
    live: row.liveRooms,
    soloSpun: percent(row.soloSpunRooms, row.rooms),
    abandoned: percent(row.abandonedRooms, row.rooms),
    withPassword: percent(row.passwordRooms, row.rooms),
    passwordWithGuests: percent(row.passwordRoomsWithGuests, row.passwordRooms),
    guests: row.guests,
    maxGuests: row.maxGuests,
    "p:1": row.participants1,
    "p:2-4": row.participants2to4,
    "p:5-11": row.participants5to11,
    "p:12-31": row.participants12to31,
    "p:32-49": row.participants32to49,
    "p:50+": row.participants50plus,
    untouched: row.untouchedRooms,
    multiDay: row.multiDayRooms,
    // Of the rooms that were spun at all, with or without guests.
    shortSpin: countWithShare(row.shortSpinRooms, row.liveRooms + row.soloSpunRooms),
  };
}

// Rooms per source and week. "per guest" relates guest_cta rooms to the guests of that week:
// the share of guests who went on to create their own wheel from the button.
export function readableSourceRows(
  rows: WeeklySourceStats[],
  guestsByWeek: Map<string, number>,
) {
  return rows.map((row) => ({
    week: row.week,
    source: row.source,
    rooms: row.rooms,
    withGuests: countWithShare(row.roomsWithGuests, row.rooms),
    live: countWithShare(row.liveRooms, row.rooms),
    multiDay: countWithShare(row.multiDayRooms, row.rooms),
    perGuest:
      row.source === "guest_cta"
        ? percent(row.rooms, guestsByWeek.get(row.week) ?? 0)
        : "",
  }));
}

// Weekly rows per group, then one total per group: single weeks are usually too small to compare.
export function readableExperimentRows(rows: WeeklyExperimentStats[]) {
  const totals = (["A", "B"] as const).map((experiment) =>
    rows
      .filter((row) => row.experiment === experiment)
      .reduce<WeeklyExperimentStats>(
        (sum, row) => ({
          ...sum,
          rooms: sum.rooms + row.rooms,
          roomsWithGuests: sum.roomsWithGuests + row.roomsWithGuests,
          liveRooms: sum.liveRooms + row.liveRooms,
          abandonedRooms: sum.abandonedRooms + row.abandonedRooms,
          untouchedRooms: sum.untouchedRooms + row.untouchedRooms,
        }),
        {
          week: "total",
          experiment,
          rooms: 0,
          roomsWithGuests: 0,
          liveRooms: 0,
          abandonedRooms: 0,
          untouchedRooms: 0,
        },
      ),
  );

  return [...rows, ...totals].map((row) => ({
    week: row.week,
    group: row.experiment,
    rooms: row.rooms,
    withGuests: countWithShare(row.roomsWithGuests, row.rooms),
    live: countWithShare(row.liveRooms, row.rooms),
    abandoned: countWithShare(row.abandonedRooms, row.rooms),
    untouched: countWithShare(row.untouchedRooms, row.rooms),
  }));
}
