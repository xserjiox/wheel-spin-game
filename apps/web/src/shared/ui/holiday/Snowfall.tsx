import { useEffect, useRef } from "react";
import { useHoliday } from "@/shared/lib/holiday";
import { drawSnowflake } from "./draw-snowflake";
import { createFlakes, type Flake, flakePosition, snowFallHeight } from "./snow-field";

// Matches the opacity transition of .snowfall.is-off.
const FADE_MS = 700;
// Snow looks the same at 30 frames a second and costs half as much as at 60 (or a
// quarter on 120 Hz phones).
const FRAME_MS = 1000 / 30;

// Each flake is drawn once into a small image; a frame only places those images, which
// is far cheaper than tracing every flake again.
function createSprite(flake: Flake, ratio: number): HTMLCanvasElement | null {
  const sprite = document.createElement("canvas");
  const padding = flake.crystal ? 5 : 6;
  const side = Math.ceil((flake.size * 2 + padding) * ratio);
  sprite.width = side;
  sprite.height = side;
  const context = sprite.getContext("2d");
  if (!context) return null;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.globalAlpha = flake.alpha;
  const center = side / ratio / 2;
  if (flake.crystal) {
    drawSnowflake(context, center, center, flake.size, 0);
  } else {
    context.beginPath();
    context.arc(center, center, flake.size, 0, Math.PI * 2);
    // A soft shadow instead of an outline: the dot shows on light paper without
    // turning into a ring. Canvas shadows ignore the scale, hence the ratio.
    context.shadowColor = "rgba(29, 33, 27, 0.45)";
    context.shadowBlur = 3 * ratio;
    context.fillStyle = "#ffffff";
    context.fill();
  }
  return sprite;
}

export function Snowfall() {
  const { active, reducedMotion, snowEnabled } = useHoliday();
  if (!active || reducedMotion) return null;
  return <SnowCanvas falling={snowEnabled} />;
}

function SnowCanvas({ falling }: { falling: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controls = useRef({ start: () => {}, stop: () => {} });

  useEffect(() => {
    // Puts the page in its own layer so the snow passes behind cards and text.
    document.body.classList.add("has-snowfall");
    return () => document.body.classList.remove("has-snowfall");
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let ratio = 0;
    let width = 0;
    let fallHeight = 0;
    let viewportHeight = 0;
    let flakes: Flake[] = [];
    let sprites: (HTMLCanvasElement | null)[] = [];
    let frameId = 0;
    let lastDrawn = -Infinity;
    let stopTimer = 0;
    const startedAt = performance.now();

    // The canvas is as tall as the screen, so a browser bar that hides or shows while
    // scrolling changes nothing: no new canvas and no jumping flakes.
    const resize = () => {
      const nextRatio = Math.min(window.devicePixelRatio || 1, 2);
      const nextWidth = window.innerWidth;
      const nextFall = snowFallHeight(window.innerHeight, window.screen?.height ?? 0);
      viewportHeight = window.innerHeight;
      const widthChanged = nextWidth !== width || nextRatio !== ratio;
      if (!widthChanged && nextFall <= fallHeight) return;
      if (widthChanged) {
        flakes = createFlakes(nextWidth, viewportHeight);
        sprites = flakes.map((flake) => createSprite(flake, nextRatio));
      }
      // A new width (a turned phone) starts over; otherwise the canvas only grows.
      fallHeight = widthChanged ? nextFall : Math.max(nextFall, fallHeight);
      ratio = nextRatio;
      width = nextWidth;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${fallHeight}px`;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(fallHeight * ratio);
    };

    const drawFrame = (now: number) => {
      const seconds = (now - startedAt) / 1000;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      flakes.forEach((flake, index) => {
        const sprite = sprites[index];
        if (!sprite) return;
        const position = flakePosition(flake, seconds, width, fallHeight);
        // Flakes below the visible part of the page are not drawn.
        if (position.y - flake.size > viewportHeight) return;
        const half = sprite.width / 2;
        if (flake.crystal) {
          const cos = Math.cos(position.rotation);
          const sin = Math.sin(position.rotation);
          context.setTransform(
            cos,
            sin,
            -sin,
            cos,
            position.x * ratio,
            position.y * ratio,
          );
          context.drawImage(sprite, -half, -half);
          context.setTransform(1, 0, 0, 1, 0, 0);
        } else {
          context.drawImage(
            sprite,
            Math.round(position.x * ratio - half),
            Math.round(position.y * ratio - half),
          );
        }
      });
    };

    const tick = (now: number) => {
      frameId = window.requestAnimationFrame(tick);
      if (now - lastDrawn < FRAME_MS - 1) return;
      lastDrawn = now;
      drawFrame(now);
    };

    controls.current = {
      start: () => {
        window.clearTimeout(stopTimer);
        if (!frameId) frameId = window.requestAnimationFrame(tick);
      },
      // Keeps falling while the canvas fades out, then stops drawing.
      stop: () => {
        window.clearTimeout(stopTimer);
        stopTimer = window.setTimeout(() => {
          window.cancelAnimationFrame(frameId);
          frameId = 0;
          context.setTransform(1, 0, 0, 1, 0, 0);
          context.clearRect(0, 0, canvas.width, canvas.height);
        }, FADE_MS);
      },
    };

    resize();
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(stopTimer);
      controls.current = { start: () => {}, stop: () => {} };
    };
  }, []);

  useEffect(() => {
    if (falling) controls.current.start();
    else controls.current.stop();
  }, [falling]);

  return (
    <canvas
      ref={canvasRef}
      className={`snowfall ${falling ? "" : "is-off"}`}
      aria-hidden="true"
    />
  );
}
