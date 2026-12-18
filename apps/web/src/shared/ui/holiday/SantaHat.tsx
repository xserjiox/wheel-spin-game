// A Santa hat that sits on the wheel pointer. It wobbles once when it appears and when
// a spin ends, and swings while the wheel spins; at rest it stays still, so an idle page
// keeps no animation running.
export function SantaHat({ spinning }: { spinning: boolean }) {
  return (
    <div className={`santa-hat ${spinning ? "is-spinning" : ""}`} aria-hidden="true">
      <svg viewBox="0 0 60 56" focusable="false">
        <g>
          <path
            d="M9 44 C9 27 18 10 32 7 C44 5 52 12 55 21 L50.5 24 C48 19 45 16.5 41.5 17.5 C44 26 47 35 51 44 Z"
            fill="#e5453b"
            stroke="#1d211b"
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          <path
            d="M17 37 C18 27 22 19 28 14"
            fill="none"
            stroke="rgba(255, 255, 255, 0.45)"
            strokeWidth={2.2}
            strokeLinecap="round"
          />
          <g className="santa-hat-pompom">
            <circle
              cx={54}
              cy={25}
              r={6.2}
              fill="#ffffff"
              stroke="#1d211b"
              strokeWidth={1.8}
            />
          </g>
          <rect
            x={4}
            y={39.5}
            width={52}
            height={14}
            rx={7}
            fill="#ffffff"
            stroke="#1d211b"
            strokeWidth={1.8}
          />
          <path
            d="M12 46.5 h4 M22 47.5 h3 M32 46.5 h4 M42 47.5 h3"
            stroke="#d8d4ca"
            strokeWidth={1.6}
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
}
