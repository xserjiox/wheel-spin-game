// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { trackAnalyticsEvent } from "@/shared/lib/analytics";
import { I18nProvider } from "@/shared/lib/i18n";
import { SupportProject } from "./SupportProject";

vi.mock("@/shared/lib/analytics", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/lib/analytics")>()),
  trackAnalyticsEvent: vi.fn(),
}));

describe("SupportProject", () => {
  beforeEach(() => vi.mocked(trackAnalyticsEvent).mockClear());
  afterEach(() => {
    cleanup();
    Reflect.deleteProperty(navigator, "share");
  });

  it("counts the tap once and says honestly that support is not set up yet", () => {
    const onClose = vi.fn();
    render(
      <I18nProvider initialLocale="ru">
        <SupportProject role="guest" placement="after_spin" onClose={onClose} />
      </I18nProvider>,
    );

    expect(screen.getByRole("heading", { name: "Нравится GatherWheel?" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Поддержать проект" }));
    expect(trackAnalyticsEvent).toHaveBeenCalledExactlyOnceWith("support_click", {
      role: "guest",
      placement: "after_spin",
    });
    expect(screen.getByText(/Приём поддержки ещё не настроен/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Не сейчас" }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("shares the home page in the visitor's language", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", { configurable: true, value: share });
    render(
      <I18nProvider initialLocale="es">
        <SupportProject role="host" placement="settings" />
      </I18nProvider>,
    );

    expect(screen.queryByRole("button", { name: "No ahora" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Apoyar el proyecto" }));
    fireEvent.click(screen.getByRole("button", { name: "Compartir GatherWheel" }));
    await waitFor(() =>
      expect(share).toHaveBeenCalledWith({
        text: "Una ruleta compartida gratis: todos giran la misma ruleta desde su celular",
        url: `${window.location.origin}/es/`,
      }),
    );
  });
});
