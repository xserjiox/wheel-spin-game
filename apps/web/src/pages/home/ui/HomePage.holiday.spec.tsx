// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { hydrateRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderHome } from "@/entry-server";
import { HOLIDAY_SNOW_STORAGE_KEY, HolidayProvider } from "@/shared/lib/holiday";
import { I18nProvider } from "@/shared/lib/i18n";
import { HomePage } from "./HomePage";

describe("home page in the holiday season", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 24, 18));
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn().mockReturnValue({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    });
    // jsdom has no canvas; the snow simply does not draw.
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  });

  afterEach(() => {
    cleanup();
    document.body.replaceChildren();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("hydrates the pre-rendered page without mismatches, then decorates it", async () => {
    const { html } = renderHome("ru");
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.appendChild(container);
    expect(container.querySelector(".holiday-garland")).toBeNull();
    expect(container.querySelector(".snow-toggle")).toBeNull();

    const problems: string[] = [];
    vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
      problems.push(args.map(String).join(" "));
    });
    let root: Root | undefined;
    await act(async () => {
      root = hydrateRoot(
        container,
        <I18nProvider initialLocale="ru">
          <MemoryRouter initialEntries={["/ru/"]}>
            {/* A provider around a single child keeps React's generated ids the same as
                on the server, so any mismatch found here comes from the decorations. */}
            <HolidayProvider>
              <HomePage />
            </HolidayProvider>
          </MemoryRouter>
        </I18nProvider>,
        { onRecoverableError: (error) => problems.push(String(error)) },
      );
    });

    expect(problems).toEqual([]);
    expect(container.querySelector(".topbar .holiday-garland")).toBeTruthy();
    expect(container.querySelector(".topbar .snow-toggle")).toBeTruthy();
    act(() => root?.unmount());
  });

  it("removes the snow choice with the other data on this device", () => {
    window.localStorage.setItem(HOLIDAY_SNOW_STORAGE_KEY, "off");
    vi.spyOn(window, "confirm").mockReturnValue(true);
    // jsdom cannot navigate; the page reload after clearing is not part of this test.
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <I18nProvider initialLocale="en">
        <MemoryRouter initialEntries={["/"]}>
          <HolidayProvider>
            <HomePage />
          </HolidayProvider>
        </MemoryRouter>
      </I18nProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "My rooms" }));
    fireEvent.click(screen.getByRole("button", { name: "Clear data on this device" }));

    expect(window.confirm).toHaveBeenCalled();
    expect(window.localStorage.getItem(HOLIDAY_SNOW_STORAGE_KEY)).toBeNull();
  });
});
