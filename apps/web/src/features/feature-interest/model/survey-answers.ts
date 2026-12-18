import { SURVEY_ANSWERS, type SurveyAnswer } from "@/shared/lib/analytics";

// A new order for every person, so the first answers are not picked just for being first.
// "Nothing is missing" always stays last.
export function surveyAnswerOrder(random: () => number = Math.random): SurveyAnswer[] {
  const features = SURVEY_ANSWERS.filter((answer) => answer !== "nothing_missing");
  for (let index = features.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [features[index], features[other]] = [features[other], features[index]];
  }
  return [...features, "nothing_missing"];
}
