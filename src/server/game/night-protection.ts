// The time zone of the night protection (#519; owner, 2026-11-30): the zone
// of the server, which Node reads from `TZ` (UTC without it). The hours the
// admin chooses hold exactly in that zone, also across daylight saving time.
import type { StateShape } from '../../core/state/night-protection.ts';
import type { ServerFeature, StatePart } from './feature.ts';

const processZone = (): string =>
  new Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC';

/**
 * The time zone of this process: `TZ` as this thread sees it, else what the
 * runtime resolves. A worker thread keeps its own copy of the environment, so
 * a change of `TZ` there does not reach the runtime's cached zone (the
 * Stryker dry run, nightly run 47639114490); reading `TZ` first makes the zone
 * the same in forks and threads.
 */
export const serverZone = (): string => {
  const zone = process.env['TZ'];
  if (!zone) return processZone();
  try {
    return new Intl.DateTimeFormat(undefined, {
      timeZone: zone,
    }).resolvedOptions().timeZone;
  } catch {
    return processZone();
  }
};

export const serverFeature = {
  state: {
    // The next free ten above the highest (270).
    order: 280,
    keys: ['timeZone'],
    build: () => ({ timeZone: serverZone() }),
  } satisfies StatePart<StateShape>,
} satisfies ServerFeature;
