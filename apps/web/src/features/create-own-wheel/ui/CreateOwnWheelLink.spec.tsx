// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import { I18nProvider } from "@/shared/lib/i18n";
import { isGuestCtaSearch } from "../model/guest-cta";
import { CreateOwnWheelLink } from "./CreateOwnWheelLink";

function renderLink(newTab?: boolean) {
  render(
    <I18nProvider initialLocale="ru">
      <MemoryRouter>
        <CreateOwnWheelLink newTab={newTab} />
      </MemoryRouter>
    </I18nProvider>,
  );
  return screen.getByRole("link", { name: /Создать своё колесо/ });
}

describe("CreateOwnWheelLink", () => {
  afterEach(cleanup);

  it("opens the home page in the guest's language in a new tab, with the marker", () => {
    const link = renderLink();
    expect(link.getAttribute("href")).toBe("/ru/?from=guest");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.textContent).toContain("Бесплатно, без регистрации");
  });

  it("stays in the same tab when there is no room to keep", () => {
    const link = renderLink(false);
    expect(link.getAttribute("href")).toBe("/ru/?from=guest");
    expect(link.getAttribute("target")).toBeNull();
  });

  it("recognizes only its own marker", () => {
    expect(isGuestCtaSearch("?from=guest")).toBe(true);
    expect(isGuestCtaSearch("?utm_source=x&from=guest")).toBe(true);
    expect(isGuestCtaSearch("?from=ad")).toBe(false);
    expect(isGuestCtaSearch("")).toBe(false);
  });
});
