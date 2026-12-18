export type Option = {
  id: string;
  label: string;
  weight?: number;
  position: number;
  excluded?: boolean;
  // The host set this chance by hand, so edits of other slots leave it alone.
  chanceLocked?: boolean;
};

export type ActiveSpin = {
  id: string;
  optionsSnapshot: Option[];
  winnerIndex: number;
  winnerLabel: string;
  startedAt: string;
  durationMs: number;
  finalRotation: number;
};

export type RoomParticipant = {
  id: string;
  displayName: string;
  role: "HOST" | "GUEST";
  canSpin: boolean;
  online: boolean;
};

export type RoomProposal = {
  id: string;
  label: string;
  createdAt: string;
};

export type RoomState = {
  code: string;
  title: string;
  status: "LOBBY" | "SPINNING" | "CLOSED";
  version: number;
  role: "HOST" | "GUEST";
  canSpin: boolean;
  selectionMode: "REPEAT" | "ELIMINATION";
  // How long a spin lasts, chosen by the host; a leader spins for the same time.
  spinDurationMs: number;
  displayName: string;
  participantCount: number;
  participants: RoomParticipant[];
  options: Option[];
  proposals: RoomProposal[];
  myProposals: RoomProposal[];
  history: Array<{ id: string; winnerLabel: string; createdAt: string }>;
  activeSpin: ActiveSpin | null;
  hasPassword: boolean;
  expiresAt: string;
};

export type RoomMeta = {
  code: string;
  title: string;
  requiresPassword: boolean;
};

export type PersonalDataExport = {
  exportedAt: string;
  room: {
    code: string;
    title: string;
    createdAt: string;
    expiresAt: string;
  };
  participant: {
    id: string;
    displayName: string;
    role: "HOST" | "GUEST";
    canSpin: boolean;
    connectedAt: string;
    lastSeenAt: string;
  };
  proposals: Array<{
    id: string;
    label: string;
    status: "PENDING" | "ACCEPTED" | "REJECTED";
    createdAt: string;
    reviewedAt: string | null;
  }>;
};

export type Ack<T = Record<string, never>> =
  ({ ok: true } & T) | { ok: false; error: string };

// Said on the home page after the room or the person's own data was deleted.
export type HomeNotice = "room-deleted" | "own-data-deleted";

export type HomeNavigationState = { homeNotice?: HomeNotice };

export type RoomNavigationState = {
  initialRoomState?: RoomState;
  joinEntryType?: "shared_link" | "manual_code";
  showInvite?: boolean;
  // False when the room starts from a scenario or template, which needs no tailoring step.
  customizeWheel?: boolean;
};
