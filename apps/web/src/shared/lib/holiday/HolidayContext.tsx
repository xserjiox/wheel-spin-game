import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { isHolidaySeason } from "./season";
import { readSnowPreference, writeSnowPreference } from "./snow-preference";

type HolidayContextValue = {
  // Decorations show: it is the holiday season on this device.
  active: boolean;
  // The person asked for less motion: decorations stand still and no snow falls.
  reducedMotion: boolean;
  snowEnabled: boolean;
  setSnowEnabled: (enabled: boolean) => void;
};

const inactive: HolidayContextValue = {
  active: false,
  reducedMotion: false,
  snowEnabled: false,
  setSnowEnabled: () => {},
};

// Without a provider (tests, the pre-rendered home page) nothing festive renders.
const HolidayContext = createContext<HolidayContextValue>(inactive);

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

// The season starts and ends at local midnight. A page left open checks again then, and
// whenever the tab comes back into view (a computer waking from sleep misses timers).
function subscribeSeason(onChange: () => void): () => void {
  let timer = 0;
  const armForMidnight = () => {
    const now = new Date();
    const nextDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      0,
      0,
      1,
    );
    timer = window.setTimeout(() => {
      onChange();
      armForMidnight();
    }, nextDay.getTime() - now.getTime());
  };
  const onVisibilityChange = () => {
    if (document.visibilityState === "visible") onChange();
  };
  armForMidnight();
  document.addEventListener("visibilitychange", onVisibilityChange);
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", onVisibilityChange);
  };
}

const getInSeason = () => isHolidaySeason(new Date());
// Pre-rendered HTML has no decorations, so hydration starts from "off" and only then
// switches them on; the markup never differs from the server's.
const getServerFalse = () => false;

function subscribeReducedMotion(onChange: () => void): () => void {
  if (typeof window.matchMedia !== "function") return () => {};
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener?.("change", onChange);
  return () => query.removeEventListener?.("change", onChange);
}

function getReducedMotion(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia(REDUCED_MOTION_QUERY).matches
  );
}

export function HolidayProvider({ children }: { children: ReactNode }) {
  const active = useSyncExternalStore(subscribeSeason, getInSeason, getServerFalse);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    getServerFalse,
  );
  const [snowEnabled, setSnowState] = useState(() =>
    typeof window === "undefined" ? true : readSnowPreference(window.localStorage),
  );

  const setSnowEnabled = useCallback((enabled: boolean) => {
    writeSnowPreference(window.localStorage, enabled);
    setSnowState(enabled);
  }, []);

  const value = useMemo(
    () => ({ active, reducedMotion, snowEnabled, setSnowEnabled }),
    [active, reducedMotion, snowEnabled, setSnowEnabled],
  );

  return <HolidayContext.Provider value={value}>{children}</HolidayContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useHoliday(): HolidayContextValue {
  return useContext(HolidayContext);
}
