// @vitest-environment jsdom

import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HolidayProvider, useHoliday } from "./HolidayContext";

function SeasonProbe() {
  const { active } = useHoliday();
  return <p>{active ? "holiday" : "ordinary"}</p>;
}

function renderProbe() {
  return render(
    <HolidayProvider>
      <SeasonProbe />
    </HolidayProvider>,
  );
}

describe("HolidayProvider", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("switches the theme off at midnight after January 14 in a page left open", () => {
    vi.setSystemTime(new Date(2027, 0, 14, 23, 59, 50));
    renderProbe();
    expect(screen.getByText("holiday")).toBeTruthy();

    act(() => vi.advanceTimersByTime(15_000));
    expect(screen.getByText("ordinary")).toBeTruthy();
  });

  it("switches the theme on at midnight on December 15 in a page left open", () => {
    vi.setSystemTime(new Date(2026, 11, 14, 23, 59, 50));
    renderProbe();
    expect(screen.getByText("ordinary")).toBeTruthy();

    act(() => vi.advanceTimersByTime(15_000));
    expect(screen.getByText("holiday")).toBeTruthy();
  });

  it("keeps checking every midnight, not only the first one", () => {
    vi.setSystemTime(new Date(2027, 0, 13, 23, 59, 50));
    renderProbe();

    act(() => vi.advanceTimersByTime(15_000));
    expect(screen.getByText("holiday")).toBeTruthy();

    act(() => vi.advanceTimersByTime(24 * 60 * 60 * 1000));
    expect(screen.getByText("ordinary")).toBeTruthy();
  });

  it("checks again when the tab comes back, since a sleeping computer misses timers", () => {
    vi.setSystemTime(new Date(2027, 0, 14, 22, 0));
    renderProbe();
    expect(screen.getByText("holiday")).toBeTruthy();

    // The clock moves on without the timer firing, as after sleep.
    vi.setSystemTime(new Date(2027, 0, 15, 9, 0));
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(screen.getByText("ordinary")).toBeTruthy();
  });

  it("leaves no timer behind when it unmounts", () => {
    vi.setSystemTime(new Date(2026, 11, 20, 12));
    const view = renderProbe();
    expect(vi.getTimerCount()).toBe(1);

    view.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
