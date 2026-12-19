-- New rooms start with a 5 second spin. Existing rooms keep the time they already have.
ALTER TABLE "Room" ALTER COLUMN "spinDurationMs" SET DEFAULT 5000;
