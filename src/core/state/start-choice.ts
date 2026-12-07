// The key of the start place choice in the state (#400).

export type StateShape = {
  /** The choice a player without a planet has to make; null once the player has a planet or while the choice is off. */
  startChoice: {
    /** The minimum distance of two start planets in systems of one galaxy. */
    distance: number;
  } | null;
};
