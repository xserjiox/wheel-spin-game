import { useEffect, useId, useRef, useState } from "react";
import { type SupportPlacement, trackAnalyticsEvent } from "@/shared/lib/analytics";
import { copyToClipboard } from "@/shared/lib/clipboard";
import { homePathForLocale, useI18n } from "@/shared/lib/i18n";

// An honest check before payments exist: nobody is charged. It counts who would support the
// project, says that support is not set up yet, and asks them to share GatherWheel instead.
export function SupportProject({
  role,
  placement,
  onClose,
}: {
  role: "host" | "guest";
  placement: SupportPlacement;
  onClose?: () => void;
}) {
  const { locale, t } = useI18n();
  const titleId = useId();
  const cardRef = useRef<HTMLElement>(null);
  const [supported, setSupported] = useState(false);
  const [copied, setCopied] = useState(false);
  const inCard = placement === "after_spin";
  const Heading = inCard ? "h2" : "h3";

  // The card appears right after a result closes; it scrolls only if it is out of sight.
  useEffect(() => {
    if (inCard)
      cardRef.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }, [inCard]);

  const support = () => {
    if (!supported) trackAnalyticsEvent("support_click", { role, placement });
    setSupported(true);
  };

  const shareSite = async () => {
    const url = new URL(homePathForLocale(locale), window.location.origin).toString();
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ text: t("supportShareText"), url });
      } catch {
        // Closing the system share sheet also rejects; nothing to report.
      }
      return;
    }
    try {
      await copyToClipboard(url);
      setCopied(true);
    } catch {
      // Without clipboard access the button simply stays as it is.
    }
  };

  return (
    <aside
      ref={cardRef}
      className={`support-project ${inCard ? "card" : "inline"}`}
      aria-labelledby={titleId}
    >
      {onClose && (
        <button
          className="support-close"
          type="button"
          aria-label={t("surveyDismiss")}
          onClick={onClose}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      )}
      <Heading id={titleId}>{t("supportTitle")}</Heading>
      <div aria-live="polite">
        {supported ? (
          <>
            <p>{t("supportThanks")}</p>
            <button
              className="secondary-button support-share"
              type="button"
              onClick={() => void shareSite()}
            >
              {copied ? t("copied") : t("supportShare")}
            </button>
          </>
        ) : (
          <>
            <p>{t("supportCopy")}</p>
            <button
              className="primary-button support-action"
              type="button"
              onClick={support}
            >
              <span>{t("supportAction")}</span>
              <svg className="support-heart" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
              </svg>
            </button>
          </>
        )}
      </div>
    </aside>
  );
}
