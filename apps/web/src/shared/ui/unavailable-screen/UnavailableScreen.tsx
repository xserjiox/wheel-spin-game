import type { ReactNode } from "react";
import { translateError, useI18n } from "@/shared/lib/i18n";

export function UnavailableScreen({
  message = "",
  eyebrow,
  title,
  action,
  onHome,
}: {
  message?: string;
  // An unknown address is not a room, so the not-found page names its own heading.
  eyebrow?: string;
  title?: string;
  // The main way on from here; the home button then steps back to a quieter link.
  action?: ReactNode;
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
        {action}
        <button
          className={
            action ? "text-button centered-button" : "primary-button centered-button"
          }
          onClick={onHome}
        >
          {t("home")}
        </button>
      </div>
    </main>
  );
}
