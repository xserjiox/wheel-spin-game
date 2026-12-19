import { Link } from "react-router-dom";
import { homePathForLocale, useI18n } from "@/shared/lib/i18n";
import { GUEST_CTA_QUERY } from "../model/guest-cta";

// Shown to guests: they may not know that anyone can make a wheel like this one.
// Inside a room it opens a new tab, so the guest stays in the room they were invited to.
export function CreateOwnWheelLink({ newTab = true }: { newTab?: boolean }) {
  const { locale, t } = useI18n();
  const href = `${homePathForLocale(locale)}?${GUEST_CTA_QUERY}`;
  const content = (
    <>
      <span className="guest-cta-text">
        <strong>{t("guestCtaAction")}</strong>
        <span>{t("guestCtaHint")}</span>
      </span>
      <span className="guest-cta-plus" aria-hidden="true">
        +
      </span>
    </>
  );

  return newTab ? (
    <a className="guest-cta" href={href} target="_blank" rel="noopener">
      {content}
    </a>
  ) : (
    <Link className="guest-cta" to={href}>
      {content}
    </Link>
  );
}
