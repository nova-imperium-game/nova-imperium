// A view state of the client for the tests of the clock and of the lists
// (#488): a planet with its stock and levels, the research levels and a time.
// The keys of the game's own types (P, R, s, cfg, res, b) are short; they are
// written as computed names here, in one place, so no test needs a short name.
import type { Levels } from '../core/types.ts';
import { client } from '../client/logic/state.svelte.ts';
import type { V } from '../client/views/common.ts';
import { planet, U } from './fixtures.ts';

interface ShownParts {
  stock?: { m: number; c: number; d: number };
  buildings?: Levels;
  research?: Levels;
  moment?: number;
}

/** The view state with the given stock, building levels, research levels and time. */
export function shownView(parts: ShownParts = {}): V {
  const place = planet({
    ['res']: parts.stock ?? { m: 0, c: 0, d: 0 },
    ['b']: parts.buildings ?? {},
  });
  return {
    ['s']: { ['cfg']: U },
    ['P']: place,
    ['R']: { research: parts.research ?? {} },
    ['now']: parts.moment ?? 0,
    ['ui']: client.ui,
  } as unknown as V;
}
