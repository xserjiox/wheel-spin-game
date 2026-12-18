import { translateError, useI18n } from "@/shared/lib/i18n";

export function UnavailableScreen({
  message = "",
  eyebrow,
  title,
  onHome,
}: {
  message?: string;
  // An unknown address is not a room, so the not-found page names its own heading.
  eyebrow?: string;
  title?: string;
  onHome: () => void;
}) {
  const { t } = useI18n();

  return (
    <main className="center-page">
      <div className="empty-card">
        <span className="brand-mark" aria-hidden="true">
          ✦
        </span>
        <p className="eyebrow">{eyebrow ?? t("unavailable")}</p>
        {/* A malformed code and a closed room read the same, so people are not left guessing. */}
        <h1>{title ?? (message ? translateError(message, t) : t("errorClosed"))}</h1>
        <button className="primary-button centered-button" onClick={onHome}>
          {t("home")}
        </button>
      </div>
    </main>
  );
}
