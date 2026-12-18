// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from "vitest";
import { feedbackCardAfterResult } from "./feedback-cards";

const base = {
  isHost: true,
  spins: 0,
  closedResults: 1,
  surveyOffered: false,
  surveyVisible: false,
  supportOffered: false,
};

describe("cards after a closed result", () => {
  beforeEach(() => window.localStorage.clear());
  const next = (overrides: Partial<typeof base>) =>
    feedbackCardAfterResult(window.localStorage, { ...base, ...overrides });

  it("gives the host the survey on the third result, then the support card later", () => {
    expect(next({ spins: 1, closedResults: 1 })).toBeNull();
    expect(next({ spins: 2, closedResults: 2 })).toBeNull();
    // The third spin is not in the history yet; the closed results still count.
    expect(next({ spins: 2, closedResults: 3 })).toBe("survey");
    // While the survey is on screen the support card waits.
    expect(
      next({ spins: 3, closedResults: 4, surveyOffered: true, surveyVisible: true }),
    ).toBeNull();
    expect(next({ spins: 4, closedResults: 5, surveyOffered: true })).toBe("support");
    expect(next({ spins: 5, closedResults: 6, surveyOffered: true })).toBeNull();
  });

  it("gives a guest only the support card, after their third result", () => {
    expect(next({ isHost: false, spins: 7, closedResults: 2 })).toBeNull();
    expect(next({ isHost: false, spins: 8, closedResults: 3 })).toBe("support");
    expect(next({ isHost: false, spins: 9, closedResults: 4 })).toBeNull();
  });

  it("shows the support card to a host who already answered the survey", () => {
    window.localStorage.setItem(
      "gatherwheel-feedback",
      JSON.stringify({ surveyShown: true, surveyVersion: 2, features: [] }),
    );
    expect(next({ spins: 3, closedResults: 3 })).toBe("support");
  });
});
