// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/shared/lib/i18n";
import { HomePage } from "./HomePage";

const { createRoom, restoreRoom } = vi.hoisted(() => ({
  createRoom: vi.fn(),
  restoreRoom: vi.fn(),
}));

vi.mock("@/entities/room", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/room")>()),
  createRoom,
  restoreRoom,
}));

function renderHome(path: string) {
  render(
    <I18nProvider initialLocale="es">
      <MemoryRouter initialEntries={[path]}>
        <HomePage />
      </MemoryRouter>
    </I18nProvider>,
  );
}

async function submitName() {
  const name = document.querySelector<HTMLInputElement>("input[autocomplete=nickname]");
  fireEvent.change(name!, { target: { value: "Ana" } });
  fireEvent.submit(document.querySelector("form.entry-form")!);
  await waitFor(() => expect(createRoom).toHaveBeenCalledOnce());
  return createRoom.mock.calls[0][0];
}

describe("creating a room from the home page", () => {
  beforeEach(() => {
    window.localStorage.clear();
    createRoom.mockReset();
    // Never resolves: the test only looks at what was sent.
    createRoom.mockReturnValue(new Promise(() => {}));
  });

  afterEach(cleanup);

  it("sends the standard wheel and the site language, without the finished A/B test", async () => {
    renderHome("/es/");
    const input = await submitName();

    expect(input.locale).toBe("es");
    expect(input.options.length).toBeGreaterThanOrEqual(2);
    expect(input).not.toHaveProperty("starterWheels");
    expect(input).not.toHaveProperty("origin");
  });

  it("marks a room that a guest creates from the button in someone's room", async () => {
    renderHome("/es/?from=guest");
    const input = await submitName();

    expect(input.origin).toBe("guest_cta");
  });
});

describe("home form on a phone", () => {
  beforeEach(() => {
    window.localStorage.clear();
    restoreRoom.mockReset();
  });

  afterEach(cleanup);

  it("folds the title, the wheel setup and the password behind More settings", () => {
    renderHome("/es/");
    const toggle = screen.getByRole("button", { name: /Más opciones/ });
    const panel = document.getElementById(toggle.getAttribute("aria-controls")!);

    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(panel?.className).not.toContain("open");
    expect(panel?.querySelector("input[maxlength='60']")).toBeTruthy();

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(panel?.className).toContain("open");
  });

  it("opens the folded settings when the browser refuses a field inside them", () => {
    renderHome("/es/");
    const toggle = screen.getByRole("button", { name: /Más opciones/ });
    const title = document.querySelector<HTMLInputElement>("input[maxlength='60']")!;

    fireEvent.invalid(title);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
  });

  it("offers to continue in the room opened last", async () => {
    const now = Date.now();
    const room = (code: string, title: string, openedAgo: number) => ({
      code,
      title,
      role: "HOST",
      createdAt: new Date(now - 86_400_000).toISOString(),
      lastOpenedAt: new Date(now - openedAgo).toISOString(),
      expiresAt: new Date(now + 86_400_000).toISOString(),
    });
    window.localStorage.setItem(
      "gatherwheel-rooms",
      JSON.stringify({
        version: 2,
        rooms: [
          room("OLDROOM1", "Old wheel", 60_000),
          room("NEWROOM2", "Friday lunch", 1_000),
        ],
      }),
    );
    restoreRoom.mockReturnValue(new Promise(() => {}));
    renderHome("/es/");

    const banner = await screen.findByRole("button", {
      name: /Continuar\s*Friday lunch/,
    });
    fireEvent.click(banner);
    expect(restoreRoom).toHaveBeenCalledWith("NEWROOM2");
  });

  it("shows no banner without saved rooms", () => {
    renderHome("/es/");
    expect(screen.queryByRole("button", { name: /^Continuar/ })).toBeNull();
  });
});
