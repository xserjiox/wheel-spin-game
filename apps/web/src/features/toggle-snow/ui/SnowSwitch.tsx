import { useHoliday } from "@/shared/lib/holiday";
import { useI18n } from "@/shared/lib/i18n";

// The same switch as "Spin sound", placed next to it under the wheel: the room header
// has no space for another button on phones.
export function SnowSwitch() {
  const { t } = useI18n();
  const { active, reducedMotion, snowEnabled, setSnowEnabled } = useHoliday();
  if (!active || reducedMotion) return null;

  return (
    <label className="wheel-sound-toggle snow-switch">
      <input
        type="checkbox"
        checked={snowEnabled}
        onChange={(event) => setSnowEnabled(event.target.checked)}
      />
      <span className="sound-toggle-track" aria-hidden="true">
        <span />
      </span>
      <span>{t("snow")}</span>
    </label>
  );
}
