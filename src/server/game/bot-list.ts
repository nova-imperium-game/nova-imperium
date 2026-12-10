// The list „auffällige Spieler“ (#468, stage 1; owner, 2026-11-28,
// decisions 1, 2 and 8; „Geklärt“ of 2026-12-10). The hourly sweep computes
// the four signals of every player over the last 24 hours
// (src/core/bot-list.ts) and keeps the list in `bot_list`:
// * a player lands on it when at least one signal reaches its threshold; a
//   player who lands on it while the check is „Aus“ is set to „Prüfen“,
//   without a brake, with no report to the player (owner, 2026-12-10) and an
//   audit entry `system` / `botList`;
// * a player stays on it with fresh signals while one still reaches its
//   threshold, and the admin's „Aus“ holds until the player leaves and lands
//   anew [V] (decision 2 of the comment: once each landing);
// * a player leaves it when no signal reaches its threshold any more; the
//   stage the list set stays until the admin changes it [V].
// No warning, no suspension, no brake (D2; the brake stays the admin's).
import { record } from '../audit.ts';
import { playing } from '../../core/bot-hints.ts';
import {
  LIST_WINDOW_MS,
  reached,
  type SignalKey,
  signalLine,
  signalsOf,
} from '../../core/bot-list.ts';
import type { BotListEntry, StateShape } from '../../core/state/bot-list.ts';
import type { User } from '../db/repos/players.ts';
import { botSettings } from './bot-settings.ts';
import type { Ctx } from './context.ts';
import type { ServerFeature, StatePart } from './feature.ts';

/**
 * Computes the list anew for every player at the moment of the clock. A row
 * keeps the lines of the signals with the thresholds of that computation.
 */
export function refreshBotList(context: Ctx): void {
  const moment = context.now();
  const from = moment - LIST_WINDOW_MS;
  const values = botSettings(context);
  const listed = new Set(context.admin.botList().map((entry) => entry.player));
  for (const player of context.players.all()) {
    const intervals = context.playtime.active(player.id, from, moment);
    const signals = signalsOf(
      context.admin.gameActions(player.id, from),
      (time) => playing(time, intervals),
      moment,
    );
    const keys = reached(signals, values);
    context.tx(() => {
      if (keys.length === 0) {
        if (listed.has(player.id)) context.admin.dropBotList(player.id);
        return;
      }
      context.admin.putBotList({
        player: player.id,
        since: moment,
        lines: keys.map((signal) => signalLine(signal, signals, values)),
      });
      if (!listed.has(player.id)) land(context, player.id, keys, moment);
    });
  }
}

/** A player who lands on the list: „Prüfen“ while the check is off, audited. */
function land(
  context: Ctx,
  userId: string,
  keys: SignalKey[],
  moment: number,
): void {
  const before = context.admin.botCheck(userId);
  if (before === null)
    context.admin.setBotCheck(userId, { since: moment, stage: 1 });
  record(context, {
    category: 'system',
    action: 'botList',
    target: userId,
    detail: {
      signals: keys,
      before: before?.stage ?? 0,
      stage: before?.stage ?? 1,
    },
  });
}

/** The list as the admin sees it. */
export function botListOf(context: Ctx): BotListEntry[] {
  return context.admin.botList().map((entry) => ({
    player: entry.player,
    name: context.players.get(entry.player)?.name ?? entry.player,
    since: entry.since,
    stage: context.admin.botCheck(entry.player)?.stage ?? 0,
    lines: entry.lines,
  }));
}

const listFor = (context: Ctx, user: User): BotListEntry[] | null =>
  user.admin ? botListOf(context) : null;

export const serverFeature = {
  state: {
    order: 300,
    keys: ['botList'],
    build: (context, user) => ({ botList: listFor(context, user) }),
  } satisfies StatePart<StateShape>,
  jobs: [
    {
      every: 'hourly',
      order: 60,
      name: 'bot list',
      action: 'sweep',
      failure: 'Bot list failed',
      perform: ({ context }) => refreshBotList(context),
    },
  ],
} satisfies ServerFeature;
