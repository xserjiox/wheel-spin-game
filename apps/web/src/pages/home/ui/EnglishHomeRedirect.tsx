import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useI18n } from "@/shared/lib/i18n";
import { LoadingScreen } from "@/shared/ui/loading-screen";

// "/" is the English home, but people type /en/ to get English; it used to show "not found".
export function EnglishHomeRedirect() {
  const navigate = useNavigate();
  const { setLocale } = useI18n();

  useEffect(() => {
    setLocale("en");
    navigate("/", { replace: true });
  }, [navigate, setLocale]);

  return <LoadingScreen />;
}
