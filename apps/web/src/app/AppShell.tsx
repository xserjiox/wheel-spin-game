import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { ConsentBanner, ConsentProvider, useConsent } from "@/features/manage-consent";
import { applyAnalyticsConsent, trackAnalyticsPageView } from "@/shared/lib/analytics";
import { HolidayProvider } from "@/shared/lib/holiday";
import { Snowfall } from "@/shared/ui/holiday";

function AnalyticsPageTracker() {
  const location = useLocation();
  const { choice } = useConsent();

  useEffect(() => {
    if (choice !== "granted") return;
    applyAnalyticsConsent(true);
    trackAnalyticsPageView(location.pathname, location.search);
  }, [choice, location.pathname, location.search]);

  return null;
}

function RouteScrollReset() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [location.pathname]);

  return null;
}

export function AppShell() {
  return (
    <ConsentProvider>
      <HolidayProvider>
        <AnalyticsPageTracker />
        <RouteScrollReset />
        <Snowfall />
        <Outlet />
        <ConsentBanner />
      </HolidayProvider>
    </ConsentProvider>
  );
}
