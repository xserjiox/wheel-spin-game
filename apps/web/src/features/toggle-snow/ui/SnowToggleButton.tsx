import { useHoliday } from "@/shared/lib/holiday";
import { useI18n } from "@/shared/lib/i18n";

// Header button that stops or restarts the holiday snow. Hidden outside the season and
// when the person asked for less motion, since there is no snow then.
export function SnowToggleButton() {
  const { t } = useI18n();
  const { active, reducedMotion, snowEnabled, setSnowEnabled } = useHoliday();
  if (!active || reducedMotion) return null;

  return (
    <button
      type="button"
      className="snow-toggle"
      aria-label={t("snow")}
      aria-pressed={snowEnabled}
      title={snowEnabled ? t("turnSnowOff") : t("turnSnowOn")}
      onClick={() => setSnowEnabled(!snowEnabled)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <g className="snow-toggle-flake">
          {[0, 60, 120].map((angle) => (
            <path
              key={angle}
              d="M12 3v18M9.6 5.3 12 7.6l2.4-2.3M9.6 18.7 12 16.4l2.4 2.3"
              transform={`rotate(${angle} 12 12)`}
            />
          ))}
        </g>
        <path className="snow-toggle-slash" d="M4 20 20 4" />
      </svg>
    </button>
  );
}
