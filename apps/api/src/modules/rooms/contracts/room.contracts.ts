import { z } from "zod";
import { MAX_OPTIONS, ROOM_LOCALES } from "../../../shared/config/room.config";
import { MAX_DISPLAY_NAME_LENGTH } from "../domain/name-policy";
import { flattenLineBreaks, hasVisibleText } from "../domain/visible-text";

const cleanText = (max: number) =>
  z
    .string()
    .transform(flattenLineBreaks)
    .pipe(z.string().trim().min(1).max(max).refine(hasVisibleText));
// Players get 3 to 120 seconds. Outside production a 1 second spin is allowed too, to keep
// manual checks quick. The web app mirrors these limits.
const minSpinDurationMs = process.env.NODE_ENV === "production" ? 3_000 : 1_000;
const spinDurationMs = z.number().int().min(minSpinDurationMs).max(120_000);
// A password of spaces looks empty to the host but still locks the room, so it is refused.
// An empty password means no password.
const roomPassword = z
  .string()
  .max(72)
  .refine((password) => password === "" || password.trim() !== "");

export const createRoomSchema = z.object({
  hostName: cleanText(MAX_DISPLAY_NAME_LENGTH),
  title: cleanText(60).default("Кому повезёт?"),
  password: roomPassword.optional().default(""),
  options: z.array(cleanText(80)).min(2).max(100).optional(),
  // Clients from the finished starting-wheel A/B test send both wheels instead of options;
  // a page opened before the update may still do so, and then the standard wheel is used.
  starterWheels: z
    .object({
      standard: z.array(cleanText(80)).min(2).max(MAX_OPTIONS),
      blank: z.array(cleanText(80)).min(2).max(MAX_OPTIONS),
    })
    .optional(),
  selectionMode: z.enum(["REPEAT", "ELIMINATION"]).default("REPEAT"),
  // The host's site language, for the link preview. Unknown values are dropped, not refused.
  locale: z.enum(ROOM_LOCALES).optional().catch(undefined),
  // Set when the host came from the "Create your own wheel" button in someone else's room.
  origin: z.enum(["guest_cta"]).optional().catch(undefined),
});

export const joinRoomSchema = z.object({
  name: cleanText(MAX_DISPLAY_NAME_LENGTH),
  // Rooms created before spaces-only passwords were refused may still have one.
  password: z.string().max(72).optional().default(""),
});

export const roomCodeSchema = z.string().trim().min(6).max(16);

export const titleSchema = z.object({ title: cleanText(60) });
export const passwordSchema = z.object({ password: roomPassword });
export const optionSchema = z.object({ label: cleanText(80) });
export const optionsReplaceSchema = z.object({
  labels: z.array(cleanText(80)).min(2).max(MAX_OPTIONS),
});
export const optionRemoveSchema = z.object({ optionId: z.string().uuid() });
export const optionRestoreSchema = z.object({ optionId: z.string().uuid() });
export const optionChanceSchema = z.object({
  optionId: z.string().uuid(),
  chance: z.number().min(1).max(99).multipleOf(0.1),
});
export const optionChanceResetSchema = z.object({ optionId: z.string().uuid() });
export const optionChanceUnlockSchema = z.object({ optionId: z.string().uuid() });
export const selectionModeSchema = z.object({
  selectionMode: z.enum(["REPEAT", "ELIMINATION"]),
});
export const proposalReviewSchema = z.object({
  proposalId: z.string().uuid(),
  decision: z.enum(["accept", "reject"]),
});
export const proposalUpdateSchema = z.object({
  proposalId: z.string().uuid(),
  label: cleanText(80),
});
export const proposalRemoveSchema = z.object({
  proposalId: z.string().uuid(),
});
export const participantKickSchema = z.object({
  participantId: z.string().uuid(),
});
export const participantSpinPermissionSchema = z.object({
  participantId: z.string().uuid(),
  canSpin: z.boolean(),
});
// Only the host's own spin may name a duration; a leader spins with the room's setting.
export const spinSchema = z.object({
  requestId: z.string().uuid(),
  durationMs: spinDurationMs.optional(),
});
export const spinDurationSchema = z.object({ durationMs: spinDurationMs });

export type CreateRoomInput = z.infer<typeof createRoomSchema>;
export type JoinRoomInput = z.infer<typeof joinRoomSchema>;

export type PublicRoomState = {
  code: string;
  title: string;
  status: "LOBBY" | "SPINNING" | "CLOSED";
  version: number;
  role: "HOST" | "GUEST";
  canSpin: boolean;
  selectionMode: "REPEAT" | "ELIMINATION";
  spinDurationMs: number;
  displayName: string;
  participantCount: number;
  participants: Array<{
    id: string;
    displayName: string;
    role: "HOST" | "GUEST";
    canSpin: boolean;
    online: boolean;
  }>;
  options: Array<{
    id: string;
    label: string;
    weight: number;
    position: number;
    excluded: boolean;
    chanceLocked: boolean;
  }>;
  proposals: Array<{ id: string; label: string; createdAt: string }>;
  myProposals: Array<{ id: string; label: string; createdAt: string }>;
  history: Array<{
    id: string;
    winnerLabel: string;
    createdAt: string;
  }>;
  activeSpin: null | {
    id: string;
    optionsSnapshot: Array<{
      id: string;
      label: string;
      weight?: number;
      position: number;
      excluded?: boolean;
    }>;
    winnerIndex: number;
    winnerLabel: string;
    startedAt: string;
    durationMs: number;
    finalRotation: number;
  };
  hasPassword: boolean;
  expiresAt: string;
};
