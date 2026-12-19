-- Daily totals: spun rooms whose host chose a spin shorter than 5 seconds.
ALTER TABLE "DailyRoomStat" ADD COLUMN "shortSpinRooms" INTEGER NOT NULL DEFAULT 0;
