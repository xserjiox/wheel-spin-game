// Whether the holiday snow falls, remembered on this device; "Clear data on this device"
// removes it. Listed in the cookie policy.
export const HOLIDAY_SNOW_STORAGE_KEY = "gatherwheel-holiday-snow";

export function readSnowPreference(storage: Storage): boolean {
  try {
    return storage.getItem(HOLIDAY_SNOW_STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function writeSnowPreference(storage: Storage, enabled: boolean): void {
  try {
    storage.setItem(HOLIDAY_SNOW_STORAGE_KEY, enabled ? "on" : "off");
  } catch {
    // Blocked storage only means the choice is not remembered after a reload.
  }
}
