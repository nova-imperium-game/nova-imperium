// When the planet animations pause (#488, D3; owner, 2026-11-28): while the
// tab is hidden, outside the visible area, and below 20 % of the battery
// without charging where the browser tells it (the Battery Status API,
// Chromium only). „Animationen“ and „Bewegung reduzieren“ stay as they are.

/** The battery level below which the animations pause. */
export const LOW_BATTERY = 0.2;

/** What the Battery Status API tells. */
export interface BatteryInfo {
  charging: boolean;
  level: number;
}

/** Whether the battery is low and not charging; unknown (no API) is not low. */
export const batteryLow = (battery: BatteryInfo | null | undefined): boolean =>
  !!battery && !battery.charging && battery.level < LOW_BATTERY;

/** Whether all planet animations stand still: a hidden tab or a low battery. */
export const animationsPaused = (
  hidden: boolean,
  battery: BatteryInfo | null | undefined,
): boolean => hidden || batteryLow(battery);
