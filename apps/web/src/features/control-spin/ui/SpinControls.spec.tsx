// @vitest-environment jsdom

import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/shared/lib/i18n";
import { SpinControls } from "./SpinControls";

function Harness({
  isSpinning = false,
  onSpin = () => {},
  onCancel = () => {},
}: {
  isSpinning?: boolean;
  onSpin?: () => void;
  onCancel?: () => void;
}) {
  const [duration, setDuration] = useState("5");
  return (
    <I18nProvider>
      <SpinControls
        duration={duration}
        isSpinning={isSpinning}
        connected
        hasEnoughOptions
        setDuration={setDuration}
        onSpin={onSpin}
        onCancel={onCancel}
      />
    </I18nProvider>
  );
}

describe("SpinControls", () => {
  afterEach(cleanup);

  it("accepts a custom duration within the supported range", () => {
    render(<Harness />);

    expect(screen.getByRole("heading", { name: "Spin duration" })).toBeTruthy();
    const input = screen.getByRole("spinbutton", { name: "Custom time" });
    fireEvent.change(input, { target: { value: "45" } });

    expect((input as HTMLInputElement).value).toBe("45");
    expect(input.getAttribute("aria-invalid")).toBe("false");
    expect(
      (screen.getByRole("button", { name: "Start wheel" }) as HTMLButtonElement)
        .disabled,
    ).toBe(false);
  });

  it("offers 3, 10 and 30 seconds and shows the default 5 in the custom field", () => {
    render(<Harness />);

    const presets = screen.getAllByRole("button", { name: /^\d+ sec$/ });
    expect(presets.map((button) => button.textContent)).toEqual([
      "3 sec",
      "10 sec",
      "30 sec",
    ]);
    expect(presets.some((button) => button.classList.contains("active"))).toBe(false);
    expect(
      (screen.getByRole("spinbutton", { name: "Custom time" }) as HTMLInputElement)
        .value,
    ).toBe("5");

    fireEvent.click(screen.getByRole("button", { name: "3 sec" }));

    const input = screen.getByRole("spinbutton", { name: "Custom time" });
    expect((input as HTMLInputElement).value).toBe("3");
    expect(input.getAttribute("aria-invalid")).toBe("false");
    expect(screen.getByText("From 3 to 120 seconds")).toBeTruthy();
  });

  it("shows a host cancellation action while the wheel is spinning", () => {
    const onCancel = vi.fn();
    render(<Harness isSpinning onCancel={onCancel} />);

    fireEvent.click(screen.getByRole("button", { name: "Stop & cancel" }));

    expect(onCancel).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Start wheel" })).toBeNull();
  });
});
