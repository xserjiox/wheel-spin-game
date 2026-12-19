import { INTEREST_FEATURES, type InterestFeature } from "@/shared/lib/analytics";

export const FEEDBACK_STORAGE_KEY = "gatherwheel-feedback";
// By the third result the host knows the app well enough to say what is missing.
export const SURVEY_AFTER_SPINS = 3;
// Version 2 (December 2026) changed the answers, so people who saw version 1 are asked once more.
export const SURVEY_VERSION = 2;
// The support card waits for the third result a person closes, hosts and guests alike.
export const SUPPORT_AFTER_RESULTS = 3;

type Feedback = {
  surveyShown: boolean;
  surveyVersion: number;
  supportShown: boolean;
  features: InterestFeature[];
};

function readFeedback(storage: Storage): Feedback {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(FEEDBACK_STORAGE_KEY) ?? "{}");
    const value = (parsed && typeof parsed === "object" ? parsed : {}) as Record<
      string,
      unknown
    >;
    const features = Array.isArray(value.features) ? (value.features as unknown[]) : [];
    return {
      surveyShown: value.surveyShown === true,
      // Version 1 stored only surveyShown.
      surveyVersion:
        typeof value.surveyVersion === "number" && Number.isInteger(value.surveyVersion)
          ? value.surveyVersion
          : value.surveyShown === true
            ? 1
            : 0,
      supportShown: value.supportShown === true,
      features: INTEREST_FEATURES.filter((feature) => features.includes(feature)),
    };
  } catch {
    return { surveyShown: false, surveyVersion: 0, supportShown: false, features: [] };
  }
}

function writeFeedback(storage: Storage, feedback: Feedback): void {
  try {
    storage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(feedback));
  } catch {
    // Storage can be blocked (private mode); the page still keeps its own once-per-visit guard.
  }
}

// True only the first time this survey version is offered on this device.
export function claimSurvey(storage: Storage, completedSpins: number): boolean {
  if (completedSpins < SURVEY_AFTER_SPINS) return false;
  const feedback = readFeedback(storage);
  if (feedback.surveyVersion >= SURVEY_VERSION) return false;
  writeFeedback(storage, {
    ...feedback,
    surveyShown: true,
    surveyVersion: SURVEY_VERSION,
  });
  return true;
}

// True only once per device, after the person has closed a few results.
export function claimSupportCard(storage: Storage, closedResults: number): boolean {
  if (closedResults < SUPPORT_AFTER_RESULTS) return false;
  const feedback = readFeedback(storage);
  if (feedback.supportShown) return false;
  writeFeedback(storage, { ...feedback, supportShown: true });
  return true;
}

// True when the feature was not noted on this device before, so repeated taps count once.
export function noteInterest(storage: Storage, feature: InterestFeature): boolean {
  const feedback = readFeedback(storage);
  if (feedback.features.includes(feature)) return false;
  writeFeedback(storage, { ...feedback, features: [...feedback.features, feature] });
  return true;
}
