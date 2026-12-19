// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SURVEY_ANSWERS, trackAnalyticsEvent } from "@/shared/lib/analytics";
import { I18nProvider } from "@/shared/lib/i18n";
import { FeatureInterestButton } from "./FeatureInterestButton";
import { surveyAnswerOrder } from "../model/survey-answers";
import { MissingFeatureSurvey } from "./MissingFeatureSurvey";

vi.mock("@/shared/lib/analytics", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/lib/analytics")>()),
  trackAnalyticsEvent: vi.fn(),
}));

describe("feature interest", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.mocked(trackAnalyticsEvent).mockClear();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("thanks the host and counts the tap once", () => {
    render(
      <I18nProvider>
        <FeatureInterestButton feature="split_teams" placement="after_spin" />
      </I18nProvider>,
    );
    const button = screen.getByRole("button", { name: /Split into teams/ });
    expect(button.textContent).toContain("Soon");

    fireEvent.click(button);
    fireEvent.click(button);

    expect(button.textContent).toBe("Coming soon! Thanks — noted.");
    expect(trackAnalyticsEvent).toHaveBeenCalledOnce();
    expect(trackAnalyticsEvent).toHaveBeenCalledWith("feature_interest", {
      feature: "split_teams",
      placement: "after_spin",
    });
  });

  it("does not count the same feature again on a later visit", () => {
    const view = () =>
      render(
        <I18nProvider>
          <FeatureInterestButton feature="pro" placement="settings" />
        </I18nProvider>,
      );
    view();
    fireEvent.click(screen.getByRole("button", { name: /Pro features/ }));
    cleanup();
    view();
    fireEvent.click(screen.getByRole("button", { name: /Pro features/ }));
    expect(trackAnalyticsEvent).toHaveBeenCalledOnce();
  });

  it("asks what is missing with fixed answers only", () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    render(
      <I18nProvider>
        <MissingFeatureSurvey onClose={onClose} />
      </I18nProvider>,
    );

    expect(screen.getByText("What's missing?")).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();
    const answers = screen
      .getAllByRole("button")
      .filter((button) => button.textContent !== "×");
    // Version 2: no Pro, reels and one-second spins added, "nothing is missing" always last.
    expect(answers).toHaveLength(8);
    expect(screen.getByRole("button", { name: "One-second spins" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Pro features/ })).toBeNull();
    expect(
      screen.getByRole("button", { name: "Slot machine reels instead of a wheel" }),
    ).toBeTruthy();
    expect(answers.at(-1)?.textContent).toBe("Nothing, it has everything");
    expect(trackAnalyticsEvent).toHaveBeenCalledExactlyOnceWith("survey_view", {
      survey_version: 2,
    });

    fireEvent.click(screen.getByRole("button", { name: "Projector mode" }));
    expect(trackAnalyticsEvent).toHaveBeenCalledWith("feature_interest", {
      feature: "projector_mode",
      placement: "survey",
    });
    expect(screen.getByText("Coming soon! Thanks — noted.")).toBeTruthy();

    act(() => vi.advanceTimersByTime(2_500));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("can be dismissed without answering", () => {
    const onClose = vi.fn();
    render(
      <I18nProvider>
        <MissingFeatureSurvey onClose={onClose} />
      </I18nProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Not now" }));
    expect(onClose).toHaveBeenCalled();
    expect(trackAnalyticsEvent).not.toHaveBeenCalledWith(
      "feature_interest",
      expect.anything(),
    );
  });

  it("counts a content host without noting a feature", () => {
    render(
      <I18nProvider>
        <MissingFeatureSurvey onClose={vi.fn()} />
      </I18nProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Nothing, it has everything" }));
    expect(trackAnalyticsEvent).toHaveBeenCalledWith("feature_interest", {
      feature: "nothing_missing",
      placement: "survey",
    });
    expect(window.localStorage.getItem("gatherwheel-feedback")).toBeNull();
  });
});

describe("survey answer order", () => {
  it("shuffles the features and keeps nothing_missing last", () => {
    const first = surveyAnswerOrder(() => 0);
    const second = surveyAnswerOrder(() => 0.99);
    expect(first.at(-1)).toBe("nothing_missing");
    expect(second.at(-1)).toBe("nothing_missing");
    expect(new Set(first)).toEqual(new Set(SURVEY_ANSWERS));
    expect(first).not.toEqual(second);
    expect(first).not.toContain("pro");
  });
});
