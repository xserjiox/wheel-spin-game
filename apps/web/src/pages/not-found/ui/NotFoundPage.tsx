import { useNavigate } from "react-router-dom";
import { homePathForLocale, useI18n } from "@/shared/lib/i18n";
import { UnavailableScreen } from "@/shared/ui/unavailable-screen";

export function NotFoundPage() {
  const navigate = useNavigate();
  const { locale, t } = useI18n();

  return (
    <UnavailableScreen
      eyebrow="404"
      title={t("pageNotFound")}
      onHome={() => navigate(homePathForLocale(locale))}
    />
  );
}
