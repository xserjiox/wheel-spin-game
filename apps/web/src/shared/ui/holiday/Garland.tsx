import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useHoliday } from "@/shared/lib/holiday";
import { type GarlandBulb, type GarlandLayout, layoutGarland } from "./garland-layout";

// The wheel's sector colours, and a deeper shade of each for an unlit bulb, so it looks
// like coloured glass rather than grey.
const BULB_COLORS = [
  "#ff7957",
  "#d7ff44",
  "#826ff2",
  "#f7c84b",
  "#63b9e8",
  "#68c99c",
  "#ef8eae",
];
const BULB_DEEP = [
  "#c4492f",
  "#8fae12",
  "#4f3fbf",
  "#c08a12",
  "#2f80b0",
  "#2f8f63",
  "#c0527a",
];
const INK = "#1d211b";
const GROUP_COUNT = 3;

// String lights hanging under a page header. The header must be positioned.
export function HolidayGarland() {
  const { active } = useHoliday();
  if (!active) return null;
  return <GarlandLights />;
}

function bulbTransform(bulb: GarlandBulb, layout: GarlandLayout): string {
  return `translate(${bulb.x} ${bulb.y}) rotate(${bulb.angle}) scale(${layout.scale})`;
}

// One drawing layer of the whole string. Blinking animates the opacity of whole layers
// (one per light group) instead of single SVG shapes, so the browser can run it without
// repainting the page on every frame.
function Layer({
  className,
  width,
  layout,
  delay,
  children,
}: {
  className: string;
  width: number;
  layout: GarlandLayout;
  delay?: number;
  children: ReactNode;
}) {
  return (
    <div
      className={`holiday-garland-layer ${className}`}
      style={
        delay === undefined
          ? undefined
          : ({ "--bulb-delay": `${delay}s` } as CSSProperties)
      }
    >
      <svg
        viewBox={`0 0 ${width} ${layout.height}`}
        preserveAspectRatio="none"
        focusable="false"
      >
        {children}
      </svg>
    </div>
  );
}

function GarlandLights() {
  const boxRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const idPrefix = `garland${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  useEffect(() => {
    // Lets content right under the header leave room for the hanging bulbs.
    document.body.classList.add("has-holiday-garland");
    return () => document.body.classList.remove("has-holiday-garland");
  }, []);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const measure = () => setWidth(Math.round(box.getBoundingClientRect().width));
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const layout = useMemo(() => (width > 0 ? layoutGarland(width) : null), [width]);
  const groups = useMemo(
    () =>
      Array.from({ length: GROUP_COUNT }, (_, group) => ({
        delay: layout?.bulbs.find((_, index) => index % GROUP_COUNT === group)
          ?.delaySeconds,
        bulbs: layout?.bulbs.filter((_, index) => index % GROUP_COUNT === group) ?? [],
      })),
    [layout],
  );

  return (
    <div
      ref={boxRef}
      className="holiday-garland"
      aria-hidden="true"
      // The drawing is laid out for this height, so the box always matches it.
      style={layout ? { height: layout.height } : undefined}
    >
      {layout && (
        <>
          {groups.map(({ delay, bulbs }, group) => (
            <Layer
              key={`glow-${group}`}
              className="holiday-garland-glow"
              width={width}
              layout={layout}
              delay={delay}
            >
              {bulbs.map((bulb) => (
                <circle
                  key={`${bulb.x}`}
                  transform={bulbTransform(bulb, layout)}
                  cx={0}
                  cy={13}
                  r={20}
                  fill={`url(#${idPrefix}-glow-${bulb.colorIndex})`}
                />
              ))}
            </Layer>
          ))}
          <Layer className="holiday-garland-base" width={width} layout={layout}>
            <defs>
              {BULB_COLORS.map((color, index) => (
                <radialGradient key={color} id={`${idPrefix}-glow-${index}`}>
                  <stop offset="0%" stopColor={color} stopOpacity={0.95} />
                  <stop offset="30%" stopColor={color} stopOpacity={0.55} />
                  <stop offset="65%" stopColor={color} stopOpacity={0.18} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </radialGradient>
              ))}
              <radialGradient id={`${idPrefix}-core`}>
                <stop offset="0%" stopColor="#ffffff" stopOpacity={0.95} />
                <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
              </radialGradient>
            </defs>
            <path d={layout.wire} fill="none" stroke={INK} strokeWidth={1.5} />
            {layout.bulbs.map((bulb) => (
              <g
                key={`${bulb.x}`}
                className="holiday-bulb"
                transform={bulbTransform(bulb, layout)}
              >
                <rect x={-3.5} y={-1} width={7} height={6} rx={1.2} fill={INK} />
                <ellipse
                  cx={0}
                  cy={13}
                  rx={5.6}
                  ry={7.8}
                  fill={BULB_COLORS[bulb.colorIndex]}
                  stroke={INK}
                  strokeWidth={1.5}
                />
              </g>
            ))}
          </Layer>
          {groups.map(({ delay, bulbs }, group) => (
            <Layer
              key={`core-${group}`}
              className="holiday-garland-core"
              width={width}
              layout={layout}
              delay={delay}
            >
              {bulbs.map((bulb) => (
                <ellipse
                  key={`${bulb.x}`}
                  transform={bulbTransform(bulb, layout)}
                  cx={0}
                  cy={13.8}
                  rx={3.4}
                  ry={5}
                  fill={`url(#${idPrefix}-core)`}
                />
              ))}
            </Layer>
          ))}
          {groups.map(({ delay, bulbs }, group) => (
            <Layer
              key={`unlit-${group}`}
              className="holiday-garland-unlit"
              width={width}
              layout={layout}
              delay={delay}
            >
              {bulbs.map((bulb) => (
                <ellipse
                  key={`${bulb.x}`}
                  transform={bulbTransform(bulb, layout)}
                  cx={0}
                  cy={13}
                  rx={4.8}
                  ry={7}
                  fill={BULB_DEEP[bulb.colorIndex]}
                />
              ))}
            </Layer>
          ))}
          <Layer className="holiday-garland-shine" width={width} layout={layout}>
            {layout.bulbs.map((bulb) => (
              <ellipse
                key={`${bulb.x}`}
                transform={bulbTransform(bulb, layout)}
                cx={-1.9}
                cy={10.4}
                rx={1.3}
                ry={2.4}
                fill="#ffffff"
                opacity={0.85}
              />
            ))}
          </Layer>
        </>
      )}
    </div>
  );
}
