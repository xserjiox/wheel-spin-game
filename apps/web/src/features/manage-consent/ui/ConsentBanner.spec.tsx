// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { ConsentProvider } from "@/features/manage-consent";
import { CONSENT_STORAGE_KEY } from "@/shared/lib/consent";
import { I18nProvider } from "@/shared/lib/i18n";
import { ConsentBanner } from "./ConsentBanner";

describe("ConsentBanner", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(cleanup);

  it("offers rejection without a cookie wall and lets the user change the choice", () => {
    render(
      <I18nProvider initialLocale="en">
        <MemoryRouter>
          <ConsentProvider>
            <main>Service remains available</main>
            <ConsentBanner />
          </ConsentProvider>
        </MemoryRouter>
      </I18nProvider>,
    );

    expect(screen.getByText("Service remains available")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Allow analytics" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Reject" }));
    expect(
      JSON.parse(window.localStorage.getItem(CONSENT_STORAGE_KEY) ?? "").analytics,
    ).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Cookie settings" }));
    const analyticsToggle = screen.getByRole("checkbox") as HTMLInputElement;
    expect(analyticsToggle.checked).toBe(false);

    fireEvent.click(analyticsToggle);
    fireEvent.click(screen.getByRole("button", { name: "Save choices" }));

    expect(
      JSON.parse(window.localStorage.getItem(CONSENT_STORAGE_KEY) ?? "").analytics,
    ).toBe(true);
  });

  it("opens the preferences with both policies from the short phone text", () => {
    render(
      <I18nProvider initialLocale="ru">
        <MemoryRouter>
          <ConsentProvider>
            <ConsentBanner />
          </ConsentProvider>
        </MemoryRouter>
      </I18nProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Подробнее" }));
    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByRole("link", { name: "Политика конфиденциальности" }),
    ).toBeTruthy();
    expect(within(dialog).getByRole("link", { name: "Политика cookies" })).toBeTruthy();
    // Reading the details is not a choice, and nothing is allowed in advance.
    expect((within(dialog).getByRole("checkbox") as HTMLInputElement).checked).toBe(
      false,
    );

    // Closing brings the question back and still allows nothing.
    fireEvent.click(within(dialog).getByRole("button", { name: "Закрыть" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Отклонить" })).toBeTruthy();
    expect(window.localStorage.getItem(CONSENT_STORAGE_KEY)).toBeNull();
  });
});
