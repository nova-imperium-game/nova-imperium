// The key of the list „auffällige Spieler“ in the state of the admin (#468, stage 1).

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

export type StateShape = {
  /** Only for the admin: the list, by the moment each player landed on it. */
  botList: BotListEntry[] | null;
};
