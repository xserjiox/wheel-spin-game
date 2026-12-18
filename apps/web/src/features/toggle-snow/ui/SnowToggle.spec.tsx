// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HOLIDAY_SNOW_STORAGE_KEY, HolidayProvider } from "@/shared/lib/holiday";
import { I18nProvider } from "@/shared/lib/i18n";
import { SnowSwitch } from "./SnowSwitch";
import { SnowToggleButton } from "./SnowToggleButton";

function setToday(date: Date) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(date);
}

function mockReducedMotion(matches: boolean) {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: vi.fn().mockReturnValue({
      matches,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }),
  });
}

function renderControls() {
  return render(
    <I18nProvider initialLocale="en">
      <HolidayProvider>
        <SnowToggleButton />
        <SnowSwitch />
      </HolidayProvider>
    </I18nProvider>,
  );
}

describe("snow controls", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockReducedMotion(false);
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("turns the snow off and on from either control and remembers the choice", () => {
    setToday(new Date(2026, 11, 20, 12));
    renderControls();

    const button = screen.getByRole("button", { name: "Snow" });
    const toggle = screen.getByRole("checkbox", { name: "Snow" });
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(button.getAttribute("title")).toBe("Turn off snow");
    expect((toggle as HTMLInputElement).checked).toBe(true);

    fireEvent.click(button);
    expect(button.getAttribute("aria-pressed")).toBe("false");
    expect(button.getAttribute("title")).toBe("Turn on snow");
    expect((toggle as HTMLInputElement).checked).toBe(false);
    expect(window.localStorage.getItem(HOLIDAY_SNOW_STORAGE_KEY)).toBe("off");

    fireEvent.click(toggle);
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(window.localStorage.getItem(HOLIDAY_SNOW_STORAGE_KEY)).toBe("on");
  });

  it("starts from the choice saved on this device", () => {
    setToday(new Date(2027, 0, 5, 12));
    window.localStorage.setItem(HOLIDAY_SNOW_STORAGE_KEY, "off");
    renderControls();

    expect(
      screen.getByRole("button", { name: "Snow" }).getAttribute("aria-pressed"),
    ).toBe("false");
  });

  it("shows nothing outside the holiday season", () => {
    setToday(new Date(2027, 2, 1, 12));
    renderControls();

    expect(screen.queryByRole("button", { name: "Snow" })).toBeNull();
    expect(screen.queryByRole("checkbox", { name: "Snow" })).toBeNull();
  });

  it("shows nothing when less motion is requested, since no snow falls then", () => {
    setToday(new Date(2026, 11, 20, 12));
    mockReducedMotion(true);
    renderControls();

    expect(screen.queryByRole("button", { name: "Snow" })).toBeNull();
    expect(screen.queryByRole("checkbox", { name: "Snow" })).toBeNull();
  });
});
