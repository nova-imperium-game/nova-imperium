// The pause of the planet animations (#488, D3).
import { describe, expect, it } from 'vitest';
import { animationsPaused, batteryLow, LOW_BATTERY } from './energy-saving.ts';

describe('energy saving', () => {
  it('calls a battery below 20 % without charging low', () => {
    expect(batteryLow({ charging: false, level: 0.19 })).toBe(true);
    expect(batteryLow({ charging: false, level: LOW_BATTERY })).toBe(false);
    expect(batteryLow({ charging: true, level: 0.05 })).toBe(false);
  });

  it('does not call an unknown battery low', () => {
    expect(batteryLow(null)).toBe(false);
    expect(batteryLow(undefined)).toBe(false);
  });

  it('pauses while hidden or on a low battery', () => {
    expect(animationsPaused(false, null)).toBe(false);
    expect(animationsPaused(true, null)).toBe(true);
    expect(animationsPaused(false, { charging: false, level: 0.1 })).toBe(true);
    expect(animationsPaused(false, { charging: true, level: 0.1 })).toBe(false);
  });
});
