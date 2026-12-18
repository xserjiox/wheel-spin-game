// @vitest-environment jsdom

import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HolidayProvider, useHoliday } from "@/shared/lib/holiday";
import { HolidayGarland } from "./Garland";
import { SantaHat } from "./SantaHat";
import { Snowfall } from "./Snowfall";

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

describe("holiday decorations", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockReducedMotion(false);
    // jsdom has no canvas; the snow simply does not draw.
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      width: 1232,
    } as DOMRect);
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("hangs lights and lets snow fall behind the page in the season", () => {
    setToday(new Date(2026, 11, 24, 18));
    const { container } = render(
      <HolidayProvider>
        <Snowfall />
        <HolidayGarland />
      </HolidayProvider>,
    );

    expect(container.querySelector("canvas.snowfall")).toBeTruthy();
    expect(document.body.classList.contains("has-snowfall")).toBe(true);
    expect(container.querySelectorAll(".holiday-bulb")).toHaveLength(26);
  });

  it("fades the snow out when it is turned off", () => {
    setToday(new Date(2026, 11, 24, 18));
    window.localStorage.setItem("gatherwheel-holiday-snow", "off");
    const { container } = render(
      <HolidayProvider>
        <Snowfall />
      </HolidayProvider>,
    );

    expect(
      container.querySelector("canvas.snowfall")?.classList.contains("is-off"),
    ).toBe(true);
  });

  it("removes the page layer when the snow goes away", () => {
    setToday(new Date(2026, 11, 24, 18));
    const view = render(
      <HolidayProvider>
        <Snowfall />
      </HolidayProvider>,
    );

    view.unmount();
    expect(document.body.classList.contains("has-snowfall")).toBe(false);
  });

  it("draws no snow when less motion is requested, but keeps the lights", () => {
    setToday(new Date(2026, 11, 24, 18));
    mockReducedMotion(true);
    const { container } = render(
      <HolidayProvider>
        <Snowfall />
        <HolidayGarland />
      </HolidayProvider>,
    );

    expect(container.querySelector("canvas.snowfall")).toBeNull();
    expect(container.querySelector(".holiday-garland")).toBeTruthy();
  });

  it("renders nothing outside the season or without the provider", () => {
    setToday(new Date(2027, 3, 1, 12));
    const outside = render(
      <HolidayProvider>
        <Snowfall />
        <HolidayGarland />
      </HolidayProvider>,
    );
    expect(outside.container.innerHTML).toBe("");
    outside.unmount();

    setToday(new Date(2026, 11, 24, 18));
    const withoutProvider = render(
      <>
        <Snowfall />
        <HolidayGarland />
      </>,
    );
    expect(withoutProvider.container.innerHTML).toBe("");
  });

  it("keeps pre-rendered HTML free of decorations, even in the season", () => {
    setToday(new Date(2026, 11, 24, 18));

    expect(
      renderToString(
        <HolidayProvider>
          <Snowfall />
          <HolidayGarland />
        </HolidayProvider>,
      ),
    ).toBe("");
  });

  it("draws the lights in layers that blink by group and fit the drawing height", () => {
    setToday(new Date(2026, 11, 24, 18));
    const view = render(
      <HolidayProvider>
        <HolidayGarland />
      </HolidayProvider>,
    );
    const garland = view.container.querySelector<HTMLElement>(".holiday-garland");

    expect(garland?.style.height).toBe("34px");
    expect(view.container.querySelectorAll(".holiday-garland-base")).toHaveLength(1);
    expect(view.container.querySelectorAll(".holiday-garland-shine")).toHaveLength(1);
    for (const kind of ["glow", "core", "unlit"]) {
      const layers = [
        ...view.container.querySelectorAll<HTMLElement>(`.holiday-garland-${kind}`),
      ];
      expect(
        layers.map((layer) => layer.style.getPropertyValue("--bulb-delay")),
      ).toEqual(["0s", "-0.8s", "-1.6s"]);
      // Every bulb belongs to exactly one group of this kind.
      expect(
        layers.reduce(
          (sum, layer) => sum + layer.querySelectorAll("svg > *").length,
          0,
        ),
      ).toBe(26);
    }
    expect(document.body.classList.contains("has-holiday-garland")).toBe(true);

    view.unmount();
    expect(document.body.classList.contains("has-holiday-garland")).toBe(false);
  });

  it("keeps compact lights at their own height on a narrow header", () => {
    setToday(new Date(2026, 11, 24, 18));
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      width: 572,
    } as DOMRect);
    const { container } = render(
      <HolidayProvider>
        <HolidayGarland />
      </HolidayProvider>,
    );

    expect(container.querySelector<HTMLElement>(".holiday-garland")?.style.height).toBe(
      "26px",
    );
    expect(container.querySelector("svg")?.getAttribute("viewBox")).toBe("0 0 572 26");
  });

  it("swings the hat only while the wheel spins", () => {
    const { container, rerender } = render(<SantaHat spinning={false} />);
    expect(
      container.querySelector(".santa-hat")?.classList.contains("is-spinning"),
    ).toBe(false);

    rerender(<SantaHat spinning />);
    expect(
      container.querySelector(".santa-hat")?.classList.contains("is-spinning"),
    ).toBe(true);
  });
});

function SnowSwitchProbe() {
  const { snowEnabled, setSnowEnabled } = useHoliday();
  return (
    <button type="button" onClick={() => setSnowEnabled(!snowEnabled)}>
      toggle
    </button>
  );
}

describe("snowfall animation", () => {
  let context: Record<string, unknown>;
  let frames: FrameRequestCallback[];

  const runFrame = (time: number) => {
    const callback = frames.shift();
    act(() => callback?.(time));
  };
  const drawCount = () =>
    (context.drawImage as ReturnType<typeof vi.fn>).mock.calls.length;

  beforeEach(() => {
    window.localStorage.clear();
    mockReducedMotion(false);
    vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
    vi.setSystemTime(new Date(2026, 11, 24, 18));
    context = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      drawImage: vi.fn(),
      beginPath: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      globalAlpha: 1,
      fillStyle: "",
      strokeStyle: "",
      lineWidth: 1,
      lineCap: "butt",
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      context as unknown as CanvasRenderingContext2D,
    );
    frames = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 390 });
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 664 });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function renderSnow() {
    return render(
      <HolidayProvider>
        <Snowfall />
        <SnowSwitchProbe />
      </HolidayProvider>,
    );
  }

  it("draws prepared flake images at most 30 times a second", () => {
    renderSnow();
    // Round flakes are traced once, into their images, before the first frame.
    const tracedAtStart = (context.arc as ReturnType<typeof vi.fn>).mock.calls.length;
    expect(tracedAtStart).toBeGreaterThan(0);

    runFrame(1000);
    const first = drawCount();
    expect(first).toBeGreaterThan(0);

    runFrame(1010);
    expect(drawCount()).toBe(first);

    runFrame(1034);
    expect(drawCount()).toBeGreaterThan(first);
    expect(context.arc).toHaveBeenCalledTimes(tracedAtStart);
  });

  it("keeps falling while it fades out, then stops, and starts again", () => {
    const view = renderSnow();
    const toggle = view.getByRole("button", { name: "toggle" });

    fireEvent.click(toggle);
    expect(
      view.container.querySelector("canvas.snowfall")?.classList.contains("is-off"),
    ).toBe(true);
    expect(window.cancelAnimationFrame).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(700));
    expect(window.cancelAnimationFrame).toHaveBeenCalled();
    expect(context.clearRect).toHaveBeenCalled();

    const requested = (window.requestAnimationFrame as ReturnType<typeof vi.fn>).mock
      .calls.length;
    fireEvent.click(toggle);
    expect(window.requestAnimationFrame).toHaveBeenCalledTimes(requested + 1);
  });

  it("does not resize the canvas when only the browser bar changes the height", () => {
    const view = renderSnow();
    const canvas = view.container.querySelector<HTMLCanvasElement>("canvas.snowfall")!;
    expect(canvas.style.height).toBe("664px");

    Object.defineProperty(window, "innerHeight", { configurable: true, value: 600 });
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(canvas.style.height).toBe("664px");

    Object.defineProperty(window, "innerHeight", { configurable: true, value: 745 });
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(canvas.style.height).toBe("745px");

    Object.defineProperty(window, "innerWidth", { configurable: true, value: 844 });
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 390 });
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(canvas.style.width).toBe("844px");
    expect(canvas.style.height).toBe("390px");
  });

  it("stops drawing when it leaves the page", () => {
    const view = renderSnow();
    view.unmount();

    expect(window.cancelAnimationFrame).toHaveBeenCalled();
    expect(document.body.classList.contains("has-snowfall")).toBe(false);
  });
});
