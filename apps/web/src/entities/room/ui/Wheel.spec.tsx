// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HolidayProvider } from "@/shared/lib/holiday";
import { I18nProvider } from "@/shared/lib/i18n";
import type { ActiveSpin, Option } from "../model/types";
import { Wheel } from "./Wheel";

const options: Option[] = [
  { id: "pizza", label: "Pizza", position: 0 },
  { id: "sushi", label: "Sushi", position: 1 },
];

function mockCanvas(): CanvasRenderingContext2D {
  const context = {
    arc: vi.fn(),
    beginPath: vi.fn(),
    clearRect: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    fillText: vi.fn(),
    moveTo: vi.fn(),
    restore: vi.fn(),
    rotate: vi.fn(),
    save: vi.fn(),
    setTransform: vi.fn(),
    stroke: vi.fn(),
    translate: vi.fn(),
    fillStyle: "",
    font: "",
    lineWidth: 1,
    measureText: vi.fn(
      (text: string) =>
        ({
          width: Array.from(text).length * 7,
        }) as TextMetrics,
    ),
    strokeStyle: "",
    textAlign: "start",
    textBaseline: "alphabetic",
  } as unknown as CanvasRenderingContext2D;

  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context);
  vi.spyOn(HTMLCanvasElement.prototype, "clientWidth", "get").mockReturnValue(347);
  return context;
}

describe("Wheel", () => {
  let canvasContext: CanvasRenderingContext2D;

  beforeEach(() => {
    window.localStorage.clear();
    canvasContext = mockCanvas();
    vi.stubGlobal("PointerEvent", MouseEvent);
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn().mockReturnValue({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    });
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      callback(0);
      return 1;
    });
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(private readonly callback: ResizeObserverCallback) {}

        observe(): void {
          this.callback(
            [{ contentRect: { width: 347 } } as ResizeObserverEntry],
            this as unknown as ResizeObserver,
          );
        }

        disconnect(): void {}
        unobserve(): void {}
      },
    );
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("uses the layout width instead of the transformed bounding box", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getBoundingClientRect").mockReturnValue({
      width: 473,
      height: 473,
    } as DOMRect);

    const { container } = render(
      <I18nProvider>
        <Wheel
          options={options}
          activeSpin={null}
          canSpin
          isHost
          connected
          onSpin={() => {}}
        />
      </I18nProvider>,
    );

    const canvas = container.querySelector("canvas");
    expect(canvas?.width).toBe(347);
    expect(canvas?.height).toBe(347);
  });

  it("wears a Santa hat in the holiday season and shows extra switches", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 24, 18));

    const { container } = render(
      <I18nProvider>
        <HolidayProvider>
          <Wheel
            options={options}
            activeSpin={null}
            canSpin
            isHost
            connected
            onSpin={() => {}}
            controls={<span>Extra switch</span>}
          />
        </HolidayProvider>
      </I18nProvider>,
    );

    expect(container.querySelector(".wheel-stage.is-festive .santa-hat")).toBeTruthy();
    expect(container.querySelector(".wheel-toggles")?.textContent).toContain(
      "Extra switch",
    );
  });

  it("has no hat outside the holiday season", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2027, 5, 1, 12));

    const { container } = render(
      <I18nProvider>
        <HolidayProvider>
          <Wheel
            options={options}
            activeSpin={null}
            canSpin
            isHost
            connected
            onSpin={() => {}}
          />
        </HolidayProvider>
      </I18nProvider>,
    );

    expect(container.querySelector(".santa-hat")).toBeNull();
    expect(container.querySelector(".wheel-stage.is-festive")).toBeNull();
  });

  it("keeps mobile labels clear of the center control", () => {
    const mobileOptions = Array.from({ length: 9 }, (_, index) => ({
      id: `option-${index}`,
      label: "Кубик льда по телу",
      position: index,
    }));

    render(
      <I18nProvider>
        <Wheel
          options={mobileOptions}
          activeSpin={null}
          canSpin={false}
          isHost={false}
          connected
          onSpin={() => {}}
        />
      </I18nProvider>,
    );

    const drawnLabels = vi
      .mocked(canvasContext.fillText)
      .mock.calls.slice(-mobileOptions.length);

    expect(drawnLabels).toHaveLength(mobileOptions.length);
    expect(drawnLabels.some(([label]) => String(label).endsWith("…"))).toBe(true);
    for (const [label, x, , maxWidth] of drawnLabels) {
      const innerEdge = Math.abs(x) - canvasContext.measureText(label).width;
      expect(maxWidth).toBeUndefined();
      expect(innerEdge).toBeGreaterThanOrEqual(51);
    }
  });

  it("shows guests a non-interactive center status", () => {
    const view = render(
      <I18nProvider>
        <Wheel
          options={options}
          activeSpin={null}
          canSpin={false}
          isHost={false}
          connected
          onSpin={() => {}}
        />
      </I18nProvider>,
    );

    expect(screen.getByRole("status", { name: "LEADER SPINS" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Start spin" })).toBeNull();

    view.rerender(
      <I18nProvider>
        <Wheel
          options={options}
          activeSpin={{
            id: "guest-spin",
            optionsSnapshot: options,
            winnerIndex: 0,
            winnerLabel: "Pizza",
            startedAt: new Date(Date.now() + 10_000).toISOString(),
            durationMs: 100,
            finalRotation: 1080,
          }}
          canSpin={false}
          isHost={false}
          connected
          onSpin={() => {}}
        />
      </I18nProvider>,
    );

    expect(screen.getByRole("status", { name: "SPINNING" })).toBeTruthy();

    view.rerender(
      <I18nProvider>
        <Wheel
          options={options}
          activeSpin={null}
          canSpin={false}
          isHost={false}
          connected={false}
          onSpin={() => {}}
        />
      </I18nProvider>,
    );

    expect(screen.getByRole("status", { name: "LOADING" })).toBeTruthy();
  });

  it("lets an authorized guest start the wheel", () => {
    const onSpin = vi.fn();

    render(
      <I18nProvider>
        <Wheel
          options={options}
          activeSpin={null}
          canSpin
          canControlSpin
          isHost={false}
          connected
          onSpin={onSpin}
        />
      </I18nProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Start spin" }));

    expect(onSpin).toHaveBeenCalledOnce();
  });

  it("persists the spin sound preference", () => {
    render(
      <I18nProvider>
        <Wheel
          options={options}
          activeSpin={null}
          canSpin={false}
          isHost={false}
          connected
          onSpin={() => {}}
        />
      </I18nProvider>,
    );

    const toggle = screen.getByRole("checkbox", { name: "Spin sound" });
    expect((toggle as HTMLInputElement).checked).toBe(true);
    fireEvent.click(toggle);
    expect(window.localStorage.getItem("gatherwheel-spin-sound")).toBe("off");
  });

  it("shows the complete option label when a wheel segment is hovered", () => {
    const longLabel =
      "A complete option name that is intentionally longer than its wheel label";
    const { container } = render(
      <I18nProvider>
        <Wheel
          options={[{ ...options[0], label: longLabel }, options[1]]}
          activeSpin={null}
          canSpin
          isHost
          connected
          onSpin={() => {}}
        />
      </I18nProvider>,
    );
    const stage = container.querySelector(".wheel-stage");
    const canvas = container.querySelector("canvas");
    vi.spyOn(stage as HTMLElement, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      right: 347,
      bottom: 347,
      width: 347,
      height: 347,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    fireEvent.pointerMove(canvas as HTMLCanvasElement, {
      clientX: 327,
      clientY: 173.5,
    });

    expect(screen.getByRole("tooltip").textContent).toBe(`${longLabel}50%`);
  });

  it("replaces the host button with an opaque status while unavailable", () => {
    const activeSpin: ActiveSpin = {
      id: "host-spin",
      optionsSnapshot: options,
      winnerIndex: 0,
      winnerLabel: "Pizza",
      startedAt: new Date(Date.now() + 10_000).toISOString(),
      durationMs: 100,
      finalRotation: 1080,
    };
    const view = render(
      <I18nProvider>
        <Wheel
          options={options}
          activeSpin={activeSpin}
          canSpin={false}
          isHost
          connected
          onSpin={() => {}}
        />
      </I18nProvider>,
    );

    expect(screen.getByRole("status", { name: "SPINNING" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Start spin" })).toBeNull();

    view.rerender(
      <I18nProvider>
        <Wheel
          options={options}
          activeSpin={null}
          canSpin={false}
          isHost
          connected
          onSpin={() => {}}
        />
      </I18nProvider>,
    );

    expect(
      (screen.getByRole("button", { name: "Start spin" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });

  it("shows the result after the server clears the active spin", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-07-29T00:00:00.000Z"));
    const activeSpin: ActiveSpin = {
      id: "spin-1",
      optionsSnapshot: options,
      winnerIndex: 1,
      winnerLabel: "Sushi",
      startedAt: "2026-07-29T00:00:00.000Z",
      durationMs: 100,
      finalRotation: 1080,
    };

    const view = render(
      <I18nProvider>
        <Wheel
          options={options}
          activeSpin={activeSpin}
          canceledSpinId={null}
          canSpin={false}
          isHost
          connected
          onSpin={() => {}}
        />
      </I18nProvider>,
    );

    view.rerender(
      <I18nProvider>
        <Wheel
          options={options}
          activeSpin={null}
          canSpin
          isHost
          connected
          onSpin={() => {}}
        />
      </I18nProvider>,
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(200);
    });

    expect(screen.getByRole("dialog", { name: "Winner" })).toBeTruthy();
    expect(screen.getByText("Sushi", { exact: true })).toBeTruthy();
  });

  it("skips a stale animation when a hidden tab returns after the spin", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-07-29T00:00:00.000Z"));
    let delayedFrame: FrameRequestCallback | null = null;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      delayedFrame = callback;
      return 17;
    });
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });

    const { container } = render(
      <I18nProvider>
        <Wheel
          options={options}
          activeSpin={{
            id: "background-spin",
            optionsSnapshot: options,
            winnerIndex: 1,
            winnerLabel: "Sushi",
            startedAt: "2026-07-29T00:00:00.000Z",
            durationMs: 1_000,
            finalRotation: 1440,
          }}
          canSpin={false}
          isHost={false}
          connected
          onSpin={() => {}}
        />
      </I18nProvider>,
    );

    expect(delayedFrame).not.toBeNull();
    await act(async () => {
      vi.setSystemTime(new Date("2026-07-29T00:00:02.000Z"));
      Object.defineProperty(document, "visibilityState", {
        configurable: true,
        value: "visible",
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });

    const wheel = container.querySelector(".wheel-wrap") as HTMLElement;
    expect(wheel.style.transition).toBe("none");
    expect(wheel.style.transform).toBe("rotate(1440deg)");
    expect(screen.getByRole("dialog", { name: "Winner" })).toBeTruthy();
    expect(screen.getByText("Sushi", { exact: true })).toBeTruthy();
  });

  it("does not replay a completed spin after its result was dismissed", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-07-29T00:00:02.000Z"));
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });

    render(
      <I18nProvider>
        <Wheel
          options={options}
          activeSpin={{
            id: "already-finished-spin",
            optionsSnapshot: options,
            winnerIndex: 0,
            winnerLabel: "Pizza",
            startedAt: "2026-07-29T00:00:00.000Z",
            durationMs: 1_000,
            finalRotation: 1080,
          }}
          canSpin={false}
          isHost={false}
          connected
          onSpin={() => {}}
        />
      </I18nProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Close result" }));
    expect(screen.queryByRole("dialog", { name: "Winner" })).toBeNull();

    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    expect(screen.queryByRole("dialog", { name: "Winner" })).toBeNull();
  });

  it("moves focus into the result dialog and closes it with Escape", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-07-29T00:00:00.000Z"));
    const activeSpin: ActiveSpin = {
      id: "spin-2",
      optionsSnapshot: options,
      winnerIndex: 0,
      winnerLabel: "Pizza",
      startedAt: "2026-07-29T00:00:00.000Z",
      durationMs: 100,
      finalRotation: 1080,
    };

    render(
      <I18nProvider>
        <Wheel
          options={options}
          activeSpin={activeSpin}
          canSpin={false}
          isHost
          connected
          onSpin={() => {}}
        />
      </I18nProvider>,
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(200);
    });

    const closeButton = screen.getByRole("button", { name: "Close result" });
    expect(document.activeElement).toBe(closeButton);

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog", { name: "Winner" })).toBeNull();
    expect(document.body.style.overflow).toBe("");
  });

  it("does not show a winner after an active spin is canceled", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-07-29T00:00:00.000Z"));
    const activeSpin: ActiveSpin = {
      id: "spin-canceled",
      optionsSnapshot: options,
      winnerIndex: 0,
      winnerLabel: "Pizza",
      startedAt: "2026-07-29T00:00:00.000Z",
      durationMs: 10_000,
      finalRotation: 2160,
    };

    const view = render(
      <I18nProvider>
        <Wheel
          options={options}
          activeSpin={activeSpin}
          canSpin={false}
          isHost
          connected
          onSpin={() => {}}
        />
      </I18nProvider>,
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000);
    });
    view.rerender(
      <I18nProvider>
        <Wheel
          options={options}
          activeSpin={null}
          canceledSpinId="spin-canceled"
          canSpin
          isHost
          connected
          onSpin={() => {}}
        />
      </I18nProvider>,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(12_000);
    });

    expect(screen.queryByRole("dialog", { name: "Winner" })).toBeNull();
  });

  it("finishes a spin that was running when the wheel mounted in strict mode", async () => {
    // A page reload during a spin mounts the wheel with the spin already active.
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-07-29T00:00:00.500Z"));

    const { container } = render(
      <StrictMode>
        <I18nProvider>
          <Wheel
            options={options}
            activeSpin={{
              id: "spin-after-reload",
              optionsSnapshot: options,
              winnerIndex: 1,
              winnerLabel: "Sushi",
              startedAt: "2026-07-29T00:00:00.000Z",
              durationMs: 1_000,
              finalRotation: 1440,
            }}
            canSpin={false}
            isHost
            connected
            onSpin={() => {}}
          />
        </I18nProvider>
      </StrictMode>,
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(700);
    });

    const wheel = container.querySelector(".wheel-wrap") as HTMLElement;
    expect(wheel.style.transform).toBe("rotate(1440deg)");
    expect(screen.getByRole("dialog", { name: "Winner" })).toBeTruthy();
  });

  it("keeps the spun wheel on screen until the result is closed", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-07-29T00:00:00.000Z"));
    const threeOptions: Option[] = [
      ...options,
      { id: "tacos", label: "Tacos", position: 2 },
    ];
    const drawnLabels = () =>
      vi.mocked(canvasContext.fillText).mock.calls.map(([text]) => text);
    const props = { canSpin: false, isHost: true, connected: true, onSpin: () => {} };

    const view = render(
      <I18nProvider>
        <Wheel
          {...props}
          options={threeOptions}
          activeSpin={{
            id: "no-repeat-spin",
            optionsSnapshot: threeOptions,
            winnerIndex: 1,
            winnerLabel: "Sushi",
            startedAt: "2026-07-29T00:00:00.000Z",
            durationMs: 100,
            finalRotation: 1080,
          }}
        />
      </I18nProvider>,
    );
    // No-repeat mode sets the winner aside as soon as the server finishes the spin.
    view.rerender(
      <I18nProvider>
        <Wheel
          {...props}
          options={threeOptions.filter((option) => option.id !== "sushi")}
          activeSpin={null}
        />
      </I18nProvider>,
    );
    vi.mocked(canvasContext.fillText).mockClear();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(200);
    });

    expect(screen.getByRole("dialog", { name: "Winner" })).toBeTruthy();
    expect(drawnLabels()).toContain("Sushi");

    vi.mocked(canvasContext.fillText).mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Close result" }));

    expect(drawnLabels()).toEqual(expect.arrayContaining(["Pizza", "Tacos"]));
    expect(drawnLabels()).not.toContain("Sushi");
  });

  it("does not draw a line to the centre when one slot fills the wheel", () => {
    render(
      <I18nProvider>
        <Wheel
          options={[{ id: "only", label: "Only", position: 0 }]}
          activeSpin={null}
          canSpin={false}
          isHost
          connected
          onSpin={() => {}}
        />
      </I18nProvider>,
    );

    expect(canvasContext.moveTo).not.toHaveBeenCalled();
    expect(canvasContext.arc).toHaveBeenCalledWith(
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
      0,
      Math.PI * 2,
    );
  });

  it("gives touching sectors different colours when the slot count wraps the palette", () => {
    const fills: string[] = [];
    Object.defineProperty(canvasContext, "fillStyle", {
      configurable: true,
      get: () => fills.at(-1) ?? "",
      set: (value: string) => fills.push(value),
    });
    const eight = Array.from({ length: 8 }, (_, index) => ({
      id: `option-${index}`,
      label: `Option ${index}`,
      position: index,
    }));

    render(
      <I18nProvider>
        <Wheel
          options={eight}
          activeSpin={null}
          canSpin={false}
          isHost
          connected
          onSpin={() => {}}
        />
      </I18nProvider>,
    );

    // Each sector sets its own colour, then the label colour.
    const sectorColors = fills.filter((fill) => fill !== "#1d211b").slice(-8);
    expect(sectorColors.at(-1)).not.toBe(sectorColors[0]);
    expect(sectorColors.at(-1)).not.toBe(sectorColors.at(-2));
  });
});
