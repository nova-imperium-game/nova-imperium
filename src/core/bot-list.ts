// The list „auffällige Spieler“ of the check for automated play (#468, stage
// 1; owner, 2026-11-28, decisions 1, 2 and 8; „Geklärt“ of 2026-12-10).
// Computed for every player from what the server keeps anyway: the game
// actions of the audit log, the hits of the action limit of #328 and the
// intervals of active play time of #231, over the last 24 hours [V]. A player
// is on the list while at least one of the four signals reaches its
// threshold; every threshold is a server-wide setting of the admin (tab
// „Automatisierung“) with a starting value [V].
import type { BotSetting, BotValues } from './bot-brake.ts';
import { LIST_SETTING_TEXTS, SIGNAL_LINES } from './bot-list-texts.ts';
import {
  BRAKE_ACTION,
  gapsOf,
  LIMIT_ACTION,
  type Action,
} from './bot-hints.ts';

const HOUR_MS = 3600000;

/** The window of the list: the last 24 hours [V] (the issue: „hours with at least one action in the last 24 h“). */
const LIST_HOURS = 24;

/** The window in milliseconds. */
export const LIST_WINDOW_MS = LIST_HOURS * HOUR_MS;

/**
 * The thresholds of the list with their starting values [V]; the labels and
 * explanations are [V]. They are part of `BOT_SETTINGS` (src/core/bot-brake.ts).
 */
const setting = (
  name: keyof typeof LIST_SETTING_TEXTS,
  lowest: number,
  highest: number,
  start: number,
): BotSetting => ({
  key: name,
  min: lowest,
  max: highest,
  def: start,
  ...LIST_SETTING_TEXTS[name],
});

export const LIST_SETTINGS: readonly BotSetting[] = [
  setting('botListMinActions', 2, 10000, 50),
  setting('botListOutsideShare', 1, 100, 50),
  setting('botListLimitHits', 1, 24, 3),
  setting('botListSpread', 0, 60, 1),
  setting('botListHours', 1, 24, 20),
];

/** The four signals of a player over the window. */
export interface Signals {
  /** The game actions (the hits of the limit and the brake not counted). */
  actions: number;
  /** The share of the actions in no interval of active play time, in whole percent. */
  outsideShare: number;
  /** The hits of the action limit. */
  limitHits: number;
  /** The middle half of the gaps in seconds; null with fewer than two actions. */
  lower: number | null;
  upper: number | null;
  /** The hours of the window with at least one action. */
  activeHours: number;
}

/** A player on the list as the admin sees it. */
export interface BotListEntry {
  player: string;
  name: string;
  /** When the player landed on the list. */
  since: number;
  /** The stage of the check now (0 „Aus“ after the admin switched it off). */
  stage: number;
  /** The signals that put the player on the list, one line each. */
  lines: string[];
}

/** A signal that reached its threshold. */
export type SignalKey = 'outside' | 'limit' | 'rhythm' | 'clock';

/**
 * The signals of one player at `moment`: `actions` are the player's game
 * actions of the audit log, `inPlay` says whether a moment lies in the
 * player's active play time (`playing` of src/core/bot-hints.ts); anything
 * outside `(moment − 24 h, moment]` is left out.
 */
export function signalsOf(
  actions: readonly Action[],
  inPlay: (time: number) => boolean,
  moment: number,
): Signals {
  const from = moment - LIST_WINDOW_MS;
  const inWindow = actions.filter(
    (entry) =>
      entry.time > from &&
      entry.time <= moment &&
      entry.action !== BRAKE_ACTION,
  );
  const times = inWindow
    .filter((entry) => entry.action !== LIMIT_ACTION)
    .map((entry) => entry.time)
    .sort((first, second) => first - second);
  const outside = times.filter((time) => !inPlay(time)).length;
  const hours = new Set(
    times.map((time) => Math.floor((moment - time) / HOUR_MS)),
  );
  const gaps = gapsOf(times);
  return {
    actions: times.length,
    outsideShare: times.length ? Math.round((outside * 100) / times.length) : 0,
    limitHits: inWindow.length - times.length,
    lower: gaps?.lower ?? null,
    upper: gaps?.upper ?? null,
    activeHours: hours.size,
  };
}

/** The width of the middle half in seconds, to a tenth; null without gaps. */
export const spreadOf = (signals: Signals): number | null =>
  signals.lower === null || signals.upper === null
    ? null
    : Math.round((signals.upper - signals.lower) * 10) / 10;

/** The value of a threshold, its starting value when the admin saved none. */
const limit = (values: BotValues, name: string): number =>
  values[name] ??
  LIST_SETTINGS.find((setting) => setting.key === name)?.def ??
  0;

/** The signals that reach their thresholds, in a fixed order; none puts nobody on the list. */
export function reached(signals: Signals, values: BotValues): SignalKey[] {
  const enough = signals.actions >= limit(values, 'botListMinActions');
  const spread = spreadOf(signals);
  const found: SignalKey[] = [];
  if (enough && signals.outsideShare >= limit(values, 'botListOutsideShare'))
    found.push('outside');
  if (signals.limitHits >= limit(values, 'botListLimitHits'))
    found.push('limit');
  if (enough && spread !== null && spread <= limit(values, 'botListSpread'))
    found.push('rhythm');
  if (signals.activeHours >= limit(values, 'botListHours')) found.push('clock');
  return found;
}

/** The line of a signal that put a player on the list [V]. */
export function signalLine(
  signal: SignalKey,
  signals: Signals,
  values: BotValues,
): string {
  switch (signal) {
    case 'outside':
      return SIGNAL_LINES.outside(
        signals.outsideShare,
        limit(values, 'botListOutsideShare'),
      );
    case 'limit':
      return SIGNAL_LINES.limit(
        signals.limitHits,
        limit(values, 'botListLimitHits'),
      );
    case 'rhythm':
      return SIGNAL_LINES.rhythm(
        signals.lower,
        signals.upper,
        limit(values, 'botListSpread'),
      );
    case 'clock':
      return SIGNAL_LINES.clock(
        signals.activeHours,
        LIST_HOURS,
        limit(values, 'botListHours'),
      );
  }
}
