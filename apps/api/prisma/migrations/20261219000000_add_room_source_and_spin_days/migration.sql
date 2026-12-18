-- Room: where it came from, the host's language and the days it was spun on.
ALTER TABLE "Room"
  ADD COLUMN "source" TEXT,
  ADD COLUMN "locale" TEXT,
  ADD COLUMN "spinDays" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "lastSpinDay" DATE;

-- Existing rooms keep only their last spins, so this is a lower bound for them.
UPDATE "Room" AS room
SET
  "spinDays" = days.count,
  "lastSpinDay" = days.last_day
FROM (
  SELECT
    spin."roomId",
    COUNT(DISTINCT spin."createdAt"::date)::int AS count,
    MAX(spin."createdAt"::date) AS last_day
  FROM "Spin" AS spin
  GROUP BY spin."roomId"
) AS days
WHERE days."roomId" = room.id;

-- Daily totals: one more grouping column and a counter of rooms spun on different days.
ALTER TABLE "DailyRoomStat"
  ADD COLUMN "source" TEXT NOT NULL DEFAULT 'unknown',
  ADD COLUMN "multiDayRooms" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "DailyRoomStat" DROP CONSTRAINT "DailyRoomStat_pkey";
ALTER TABLE "DailyRoomStat"
  ADD CONSTRAINT "DailyRoomStat_pkey" PRIMARY KEY ("day", "hasPassword", "experiment", "source");
