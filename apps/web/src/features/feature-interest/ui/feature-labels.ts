import type { InterestFeature, SurveyAnswer } from "@/shared/lib/analytics";
import type { Translate } from "@/shared/lib/i18n";

type LabelKey = Parameters<Translate>[0];

export const featureLabelKeys: Record<InterestFeature, LabelKey> = {
  saved_group: "featureSavedGroup",
  permanent_room: "featurePermanentRoom",
  split_teams: "featureSplitTeams",
  projector_mode: "featureProjectorMode",
  wheel_themes: "featureWheelThemes",
  pro: "featurePro",
  slot_reels: "featureSlotReels",
  one_second_spin: "featureOneSecondSpin",
};

export const surveyAnswerLabelKeys: Record<SurveyAnswer, LabelKey> = {
  ...featureLabelKeys,
  nothing_missing: "surveyNothingMissing",
};
