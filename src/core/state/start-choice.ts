// The key of the start place choice in the state (#400).

/** One of the three best of the last round: the name the archive publishes and the total points. */
export interface LookBackRow {
  name: string;
  points: number;
}

/** The own part of the look back; absent for a player who did not take part in the last round. */
export interface LookBackOwn {
  rank: number;
  among: number;
  points: number;
  /** Battles as attacker or defender, from the archived journal. */
  battles: number;
  /** The sum of the three resources at the cutoff. */
  resources: number;
  planets: number;
  moons: number;
  /** The estimated active time in milliseconds; null in an archive without it. */
  playtime: number | null;
}

/** The look back at the last finished round (owner, 2026-11-30: own statistics and the top three). */
export interface LookBack {
  round: number;
  days: number;
  best: LookBackRow[];
  yours: LookBackOwn | null;
}

export type StateShape = {
  /** The choice a player without a planet has to make; null once the player has a planet or while the choice is off. */
  startChoice: {
    /** The minimum distance of two start planets in systems of one galaxy. */
    distance: number;
    /** The number of players that started in each galaxy: the only hint about the start places. */
    galaxies: { galaxy: number; players: number }[];
    /** The last finished round; null in the first round. */
    lookBack: LookBack | null;
  } | null;
};
