// The keys of the tab „Automatisierung“ in the state of the admin (#468): the
// settings, and the list „auffällige Spieler“ (stage 1).
import type { BotSetting, BotValues } from '../bot-brake.ts';
import type { BotListEntry } from '../bot-list.ts';

export type StateShape = {
  /** Only for the admin: the settings and their saved values. */
  botSettings: { specs: readonly BotSetting[]; values: BotValues } | null;
  /** Only for the admin: the list, by the moment each player landed on it. */
  botList: BotListEntry[] | null;
};
