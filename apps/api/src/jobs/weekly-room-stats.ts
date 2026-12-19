import { PrismaClient } from "@prisma/client";
import {
  loadWeeklyExperimentStats,
  loadWeeklyRoomStats,
  loadWeeklySourceStats,
} from "../shared/database/room-stats";
import {
  readableExperimentRows,
  readableSourceRows,
  readableWeekRow,
} from "./room-stats-report";

function weeks(): number {
  const argument = process.argv.find((value) => value.startsWith("--weeks="));
  const parsed = Number(argument?.split("=")[1] ?? 8);
  return Number.isSafeInteger(parsed) && parsed > 0 ? Math.min(parsed, 104) : 8;
}

async function main(): Promise<void> {
  const prisma = new PrismaClient();

  try {
    const weekCount = weeks();
    const [rows, sourceRows, experimentRows] = await Promise.all([
      loadWeeklyRoomStats(prisma, weekCount),
      loadWeeklySourceStats(prisma, weekCount),
      loadWeeklyExperimentStats(prisma, weekCount),
    ]);
    if (process.argv.includes("--json")) {
      console.log(
        JSON.stringify(
          { weeks: rows, sources: sourceRows, startingWheelTest: experimentRows },
          null,
          2,
        ),
      );
      return;
    }
    console.log("Weeks start on Monday (UTC). Participants include the host.");
    console.log(
      "untouched = the starting options were never changed (counted for all rooms" +
        " since Dec 19, 2026). multiDay = spun on two or more different days." +
        "\nshortSpin = spun rooms with a spin time below 5 seconds, and their share.",
    );
    console.table(rows.map(readableWeekRow));
    console.log(
      "\nWhere rooms come from (since Dec 19, 2026): new, returning (old passes only)," +
        "\nreturning_host, former_guest, guest_cta (the button for guests)." +
        "\nperGuest = guest_cta rooms per guest of the same week.",
    );
    if (sourceRows.length) {
      const guestsByWeek = new Map(rows.map((row) => [row.week, row.guests]));
      console.table(readableSourceRows(sourceRows, guestsByWeek));
    } else console.log("No rooms with a recorded source yet.");
    if (experimentRows.length) {
      console.log(
        "\nStarting wheel test (ended Dec 19, 2026): A = standard options," +
          " B = neutral placeholders. Rooms with a template are not included.",
      );
      console.table(readableExperimentRows(experimentRows));
    }
  } finally {
    await prisma.$disconnect();
  }
}

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
