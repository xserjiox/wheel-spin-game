import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { homePathForLocale, useI18n } from "@/shared/lib/i18n";
import { UnavailableScreen } from "@/shared/ui/unavailable-screen";

export function NotFoundPage() {
  const navigate = useNavigate();
  const { locale, t } = useI18n();

  // The tab used to keep the home page title on an unknown address.
  useEffect(() => {
    document.title = `${t("pageNotFound")} | GatherWheel`;
    return () => {
      document.title = t("metaTitle");
    };
  }, [t]);

  return (
    <UnavailableScreen
      eyebrow="404"
      title={t("pageNotFound")}
      onHome={() => navigate(homePathForLocale(locale))}
    />
  );
}
