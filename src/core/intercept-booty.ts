// Who gets the cargo after the battle of an interception (#444). Kept apart
// from src/core/intercept.ts: that file is read by the mission's rules while
// the catalog loads, and the loot rules read the catalog.
import { cutLoot } from './loot.ts';
import { splitLoot } from './union.ts';
import type { Resources } from './types.ts';

/** The cargo of an interception's battle: what each interceptor takes and what the transport keeps. */
export interface Booty {
  /** The share of each interceptor, in the order given: by its free hold. */
  shares: Resources[];
  /** The cargo the transport still carries when it lands. */
  kept: Resources;
}

const NOTHING: Readonly<Resources> = { m: 0, c: 0, d: 0 };

/**
 * Who gets the cargo after the battle (269a): when the interceptors win, they
 * take it as far as their free holds carry it (`spaces`, one per interceptor,
 * split by space as the loot of an attack union is) and the rest is lost,
 * the transport being gone; otherwise the transport lands with its cargo cut
 * to the hold of its surviving ships (`keptSpace`), and what no longer fits
 * is lost. The same cut as the loot of an attack: `cutLoot`.
 */
export function booty(
  cargo: Resources,
  winner: 'att' | 'def' | 'draw',
  spaces: readonly number[],
  keptSpace: number,
): Booty {
  if (winner === 'att')
    return {
      shares: splitLoot(
        cutLoot(
          cargo,
          spaces.reduce((total, room) => total + room, 0),
        ),
        spaces,
      ),
      kept: { ...NOTHING },
    };
  return {
    shares: spaces.map(() => ({ ...NOTHING })),
    kept: cutLoot(cargo, keptSpace),
  };
}
