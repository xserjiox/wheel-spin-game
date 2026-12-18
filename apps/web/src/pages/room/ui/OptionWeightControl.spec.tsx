// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/shared/lib/i18n";
import { OptionChanceControl } from "./RoomPage";

describe("OptionChanceControl", () => {
  it("accepts a localized decimal chance", async () => {
    const updateChance = vi.fn().mockResolvedValue({ ok: true });
    render(
      <I18nProvider initialLocale="ru">
        <OptionChanceControl
          option={{ id: "pizza", label: "Пицца", position: 0, weight: 1 }}
          chance={20}
          maxChance={96}
          equalChance={20}
          disabled={false}
          updateChance={updateChance}
          resetChance={vi.fn()}
          unlockChance={vi.fn()}
        />
      </I18nProvider>,
    );

    const toggle = screen.getByRole("button", {
      name: "Настроить шанс слота «Пицца»",
    });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(
      screen.queryByRole("textbox", { name: "Шанс слота «Пицца»: 20%" }),
    ).toBeNull();
    fireEvent.click(toggle);
    const collapse = screen.getByRole("button", {
      name: "Скрыть настройку шанса слота «Пицца»",
    });
    expect(collapse.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("Мин. 1%")).toBeTruthy();
    expect(screen.getByText("Макс. 96%")).toBeTruthy();

    const input = screen.getByRole("textbox", { name: "Шанс слота «Пицца»: 20%" });
    fireEvent.change(input, { target: { value: "27,5" } });
    fireEvent.blur(input);

    await waitFor(() => expect(updateChance).toHaveBeenCalledWith("pizza", 27.5));
    expect((input as HTMLInputElement).value).toBe("27,5");

    fireEvent.click(collapse);
    expect(
      screen
        .getByRole("button", { name: "Настроить шанс слота «Пицца»" })
        .getAttribute("aria-expanded"),
    ).toBe("false");
    expect(
      screen.queryByRole("textbox", { name: "Шанс слота «Пицца»: 20%" }),
    ).toBeNull();
  });

  it("resets an invalid value without sending it", () => {
    const updateChance = vi.fn();
    render(
      <I18nProvider>
        <OptionChanceControl
          option={{ id: "pizza", label: "Pizza", position: 0, weight: 1.5 }}
          chance={15.5}
          maxChance={96}
          equalChance={20}
          disabled={false}
          updateChance={updateChance}
          resetChance={vi.fn()}
          unlockChance={vi.fn()}
        />
      </I18nProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Adjust chance for Pizza" }));
    const input = screen.getByRole("textbox", { name: "Chance for Pizza: 15.5%" });
    fireEvent.change(input, { target: { value: "96.1" } });
    fireEvent.blur(input);

    expect(updateChance).not.toHaveBeenCalled();
    expect((input as HTMLInputElement).value).toBe("15.5");
    // The reset is explained with the allowed range.
    expect(screen.getByRole("alert").textContent).toBe("Min 1% · Max 96%");

    fireEvent.change(input, { target: { value: "30" } });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("cancels a typed chance with Escape", () => {
    const updateChance = vi.fn();
    render(
      <I18nProvider>
        <OptionChanceControl
          option={{ id: "pizza", label: "Pizza", position: 0, weight: 1 }}
          chance={20}
          maxChance={96}
          equalChance={20}
          disabled={false}
          updateChance={updateChance}
          resetChance={vi.fn()}
          unlockChance={vi.fn()}
        />
      </I18nProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Adjust chance for Pizza" }));
    const input = screen.getByRole("textbox", { name: "Chance for Pizza: 20%" });
    input.focus();
    fireEvent.change(input, { target: { value: "45" } });
    fireEvent.keyDown(input, { key: "Escape" });

    expect(updateChance).not.toHaveBeenCalled();
    expect((input as HTMLInputElement).value).toBe("20");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("updates and commits the chance with the slider", async () => {
    const updateChance = vi.fn().mockResolvedValue({ ok: true });
    render(
      <I18nProvider>
        <OptionChanceControl
          option={{ id: "sushi", label: "Sushi", position: 1, weight: 1 }}
          chance={20}
          maxChance={96}
          equalChance={20}
          disabled={false}
          updateChance={updateChance}
          resetChance={vi.fn()}
          unlockChance={vi.fn()}
        />
      </I18nProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Adjust chance for Sushi" }));
    const slider = screen.getByRole("slider", { name: "Chance for Sushi: 20%" });
    fireEvent.change(slider, { target: { value: "96" } });
    fireEvent.pointerUp(slider);

    await waitFor(() => expect(updateChance).toHaveBeenCalledWith("sushi", 96));
    expect(
      (
        screen.getByRole("textbox", {
          name: "Chance for Sushi: 20%",
        }) as HTMLInputElement
      ).value,
    ).toBe("96");
  });

  it("disables and collapses the chance editor for an excluded option", async () => {
    const updateChance = vi.fn();
    const renderControl = (excluded: boolean) => (
      <I18nProvider>
        <OptionChanceControl
          option={{ id: "quiz", label: "Quick quiz", position: 2, weight: 1, excluded }}
          chance={excluded ? 0 : 20}
          maxChance={96}
          equalChance={20}
          disabled={false}
          updateChance={updateChance}
          resetChance={vi.fn()}
          unlockChance={vi.fn()}
        />
      </I18nProvider>
    );
    const { rerender } = render(renderControl(false));
    const toggle = screen.getByRole("button", { name: "Adjust chance for Quick quiz" });

    fireEvent.click(toggle);
    expect(
      screen
        .getByRole("button", { name: "Hide chance controls for Quick quiz" })
        .getAttribute("aria-expanded"),
    ).toBe("true");

    rerender(renderControl(true));

    const collapsedToggle = await screen.findByRole("button", {
      name: "Adjust chance for Quick quiz",
    });
    expect(collapsedToggle.getAttribute("aria-expanded")).toBe("false");
    expect((collapsedToggle as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(collapsedToggle);
    expect(collapsedToggle.getAttribute("aria-expanded")).toBe("false");
    expect(updateChance).not.toHaveBeenCalled();
  });

  it("moves the slider in whole percents, also from a tenth", async () => {
    const updateChance = vi.fn().mockResolvedValue({ ok: true });
    render(
      <I18nProvider>
        <OptionChanceControl
          option={{ id: "tea", label: "Tea", position: 0, weight: 33.3 }}
          chance={33.3}
          maxChance={98}
          equalChance={33.3}
          disabled={false}
          updateChance={updateChance}
          resetChance={vi.fn()}
          unlockChance={vi.fn()}
        />
      </I18nProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Adjust chance for Tea" }));
    const slider = screen.getByRole("slider", { name: "Chance for Tea: 33.3%" });
    expect(slider.getAttribute("step")).toBe("1");
    fireEvent.keyDown(slider, { key: "ArrowRight" });

    await waitFor(() => expect(updateChance).toHaveBeenCalledWith("tea", 34));
  });

  it("shows the lock of a chance set by hand and removes it on click", () => {
    const unlockChance = vi.fn().mockResolvedValue({ ok: true });
    render(
      <I18nProvider>
        <OptionChanceControl
          option={{
            id: "cake",
            label: "Cake",
            position: 0,
            weight: 40,
            chanceLocked: true,
          }}
          chance={40}
          maxChance={98}
          equalChance={33.3}
          disabled={false}
          updateChance={vi.fn()}
          resetChance={vi.fn()}
          unlockChance={unlockChance}
        />
      </I18nProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Remove the lock from Cake" }));
    expect(unlockChance).toHaveBeenCalledWith("cake");
  });

  it("resets a locked slot even when its chance already is the average", () => {
    const resetChance = vi.fn().mockResolvedValue({ ok: true });
    const updateChance = vi.fn();
    render(
      <I18nProvider>
        <OptionChanceControl
          option={{
            id: "pie",
            label: "Pie",
            position: 0,
            weight: 25,
            chanceLocked: true,
          }}
          chance={25}
          maxChance={97}
          equalChance={25}
          disabled={false}
          updateChance={updateChance}
          resetChance={resetChance}
          unlockChance={vi.fn()}
        />
      </I18nProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Adjust chance for Pie" }));
    fireEvent.click(
      screen.getByRole("button", {
        name: "Reset Pie to an average share and remove the lock",
      }),
    );
    expect(resetChance).toHaveBeenCalledWith("pie");
    expect(updateChance).not.toHaveBeenCalled();
  });

  it("locks a slot when the host confirms its current chance, but not on a plain blur", async () => {
    const updateChance = vi.fn().mockResolvedValue({ ok: true });
    render(
      <I18nProvider>
        <OptionChanceControl
          option={{ id: "soup", label: "Soup", position: 0, weight: 25 }}
          chance={25}
          maxChance={97}
          equalChance={25}
          disabled={false}
          updateChance={updateChance}
          resetChance={vi.fn()}
          unlockChance={vi.fn()}
        />
      </I18nProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Adjust chance for Soup" }));
    const input = screen.getByRole("textbox", { name: "Chance for Soup: 25%" });
    fireEvent.blur(input);
    expect(updateChance).not.toHaveBeenCalled();

    // Typing goes through other values on the way back to 25.
    fireEvent.change(input, { target: { value: "2" } });
    fireEvent.change(input, { target: { value: "25" } });
    fireEvent.blur(input);
    await waitFor(() => expect(updateChance).toHaveBeenCalledWith("soup", 25));
  });

  it("sends a dragged chance only when the thumb is let go", async () => {
    vi.useFakeTimers();
    try {
      const updateChance = vi.fn().mockResolvedValue({ ok: true });
      render(
        <I18nProvider>
          <OptionChanceControl
            option={{ id: "rice", label: "Rice", position: 0, weight: 25 }}
            chance={25}
            maxChance={97}
            equalChance={25}
            disabled={false}
            updateChance={updateChance}
            resetChance={vi.fn()}
            unlockChance={vi.fn()}
          />
        </I18nProvider>,
      );

      fireEvent.click(screen.getByRole("button", { name: "Adjust chance for Rice" }));
      const slider = screen.getByRole("slider", { name: "Chance for Rice: 25%" });
      fireEvent.pointerDown(slider);
      fireEvent.change(slider, { target: { value: "80" } });
      vi.advanceTimersByTime(500);
      fireEvent.change(slider, { target: { value: "30" } });
      vi.advanceTimersByTime(500);
      expect(updateChance).not.toHaveBeenCalled();

      fireEvent.pointerUp(slider);
      expect(updateChance).toHaveBeenCalledTimes(1);
      expect(updateChance).toHaveBeenCalledWith("rice", 30);
    } finally {
      vi.useRealTimers();
    }
  });
});
