import { claimSupportCard, claimSurvey } from "./feedback-storage";

export type FeedbackCard = "survey" | "support";

// One card at a time after a closed result. The host's survey comes first; the support card
// (hosts and guests) waits for a later result while the survey is still on screen.
export function feedbackCardAfterResult(
  storage: Storage,
  {
    isHost,
    spins,
    closedResults,
    surveyOffered,
    surveyVisible,
    supportOffered,
  }: {
    isHost: boolean;
    // Finished spins in the room's history; a spin appears there only once the server ends it.
    spins: number;
    // Results this person closed during this visit.
    closedResults: number;
    surveyOffered: boolean;
    surveyVisible: boolean;
    supportOffered: boolean;
  },
): FeedbackCard | null {
  if (
    isHost &&
    !surveyOffered &&
    claimSurvey(storage, Math.max(spins, closedResults))
  ) {
    return "survey";
  }
  if (surveyVisible || supportOffered) return null;
  return claimSupportCard(storage, closedResults) ? "support" : null;
}
