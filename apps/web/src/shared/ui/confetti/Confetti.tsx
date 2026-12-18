import { useEffect, useRef } from "react";
import { drawSnowflake } from "@/shared/ui/holiday";

const COLORS = [
  "#ff7957",
  "#826ff2",
  "#f7c84b",
  "#63b9e8",
  "#68c99c",
  "#ef8eae",
  "#d7ff44",
];

// Red, green, gold and white ribbons with gold stars and snowflakes.
const HOLIDAY_COLORS = ["#e5453b", "#2f9d62", "#f7c84b", "#ffffff"];
const INK = "#1d211b";

type Shape = "ribbon" | "star" | "flake";

type Particle = {
  shape: Shape;
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  size: number;
  rotation: number;
  rotationSpeed: number;
  color: string;
};

function holidayShape(): Shape {
  const roll = Math.random();
  if (roll < 0.62) return "ribbon";
  return roll < 0.82 ? "star" : "flake";
}

function traceStar(context: CanvasRenderingContext2D, radius: number): void {
  context.beginPath();
  for (let point = 0; point < 10; point += 1) {
    const length = point % 2 === 0 ? radius : radius * 0.45;
    const angle = (point * Math.PI) / 5 - Math.PI / 2;
    context.lineTo(Math.cos(angle) * length, Math.sin(angle) * length);
  }
  context.closePath();
}

export function Confetti({
  durationMs = 4_000,
  particleCount = 130,
  variant = "classic",
}: {
  durationMs?: number;
  particleCount?: number;
  variant?: "classic" | "holiday";
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let width = 0;
    let height = 0;
    let frameId = 0;
    let lastFrame = 0;
    const startedAt = performance.now();

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const holiday = variant === "holiday";
    const palette = holiday ? HOLIDAY_COLORS : COLORS;
    const particles = Array.from({ length: particleCount }, (_, index) => ({
      shape: holiday ? holidayShape() : ("ribbon" as Shape),
      x: width / 2 + (Math.random() - 0.5) * Math.min(width * 0.28, 180),
      y: Math.min(height * 0.42, height / 2) + (Math.random() - 0.5) * 50,
      velocityX: (Math.random() - 0.5) * 13,
      velocityY: -(5 + Math.random() * 9),
      size: 5 + Math.random() * 8,
      rotation: Math.random() * Math.PI,
      rotationSpeed: (Math.random() - 0.5) * 0.35,
      color: palette[index % palette.length],
    })) satisfies Particle[];

    const draw = (timestamp: number) => {
      const elapsed = timestamp - startedAt;
      const delta = Math.min(2, (timestamp - (lastFrame || timestamp)) / 16.67);
      lastFrame = timestamp;
      context.clearRect(0, 0, width, height);
      context.globalAlpha = Math.min(1, Math.max(0, (durationMs - elapsed) / 500));

      particles.forEach((particle) => {
        particle.velocityY += 0.22 * delta;
        particle.velocityX *= 0.995;
        particle.x += particle.velocityX * delta;
        particle.y += particle.velocityY * delta;
        particle.rotation += particle.rotationSpeed * delta;

        context.save();
        context.translate(particle.x, particle.y);
        context.rotate(particle.rotation);
        if (particle.shape === "star") {
          // Stars stay gold or red; green and white ones would get lost.
          traceStar(context, particle.size * 0.75);
          context.fillStyle = particle.color === "#e5453b" ? particle.color : "#f7c84b";
          context.fill();
          context.lineWidth = 1.2;
          context.strokeStyle = INK;
          context.stroke();
        } else if (particle.shape === "flake") {
          drawSnowflake(context, 0, 0, particle.size * 0.85, 0);
        } else {
          context.fillStyle = particle.color;
          context.fillRect(
            -particle.size / 2,
            -particle.size / 3,
            particle.size,
            particle.size * 0.66,
          );
          if (particle.color === "#ffffff") {
            // White ribbons need an outline on the light background.
            context.lineWidth = 1.2;
            context.strokeStyle = INK;
            context.strokeRect(
              -particle.size / 2,
              -particle.size / 3,
              particle.size,
              particle.size * 0.66,
            );
          }
        }
        context.restore();
      });

      if (elapsed < durationMs) {
        frameId = window.requestAnimationFrame(draw);
      } else {
        context.clearRect(0, 0, width, height);
      }
    };

    frameId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", resize);
      context.clearRect(0, 0, width, height);
    };
  }, [durationMs, particleCount, variant]);

  return <canvas ref={canvasRef} className="confetti-canvas" aria-hidden="true" />;
}
