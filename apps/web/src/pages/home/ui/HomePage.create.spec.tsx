// @vitest-environment jsdom

import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/shared/lib/i18n";
import { HomePage } from "./HomePage";

const createRoom = vi.hoisted(() => vi.fn());

vi.mock("@/entities/room", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/room")>()),
  createRoom,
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
