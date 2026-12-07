// What decides whether a catalog list must be computed anew while the clock
// runs (#488, D2; okf/architecture/performance-audit.md): between two states
// of the server only the resources of the planet move, so a row changes only
// when a cost turns affordable (the cost is red while the planet has less,
// the button is enabled) or when the most a yard order can pay changes. This
// is computed from the costs alone, far cheaper than the rows of the page.
import { BUILD, DEF, RES, SHIPS } from '../../core/catalog.ts';
import { lvlCost } from '../../core/economy.ts';
import type { Cost, Planet } from '../../core/types.ts';
import { orderMax } from '../../core/yard.ts';
import type { V } from '../views/common.ts';
import type { CatalogKind } from './catalog-list.ts';

const STOCKS = ['m', 'c', 'd'] as const;

/** A number with one bit per resource of a cost: set where the planet has enough of it. */
const affords = (stock: Planet['res'], cost: Cost): number =>
  STOCKS.reduce(
    (mask, name, index) =>
      mask | ((cost[index] ?? 0) <= stock[name] ? 1 << index : 0),
    0,
  );

/**
 * A string that changes exactly when what the list of `kind` shows of the
 * resources changes: the affordability of every next level (buildings,
 * research) or of one unit and the largest order (ships, defense).
 */
export function listSignature(view: V, kind: CatalogKind): string {
  const place = view.P;
  if (kind === 'building' || kind === 'research') {
    const catalog = kind === 'building' ? BUILD : RES;
    const levels = kind === 'building' ? place.b : view.R.research;
    return JSON.stringify(
      Object.entries(catalog).map(([code, entry]) =>
        affords(place.res, lvlCost(entry, (levels[code] ?? 0) + 1)),
      ),
    );
  }
  const catalog = kind === 'ship' ? SHIPS : DEF;
  return JSON.stringify(
    Object.entries(catalog).map(([code, entry]) => [
      affords(place.res, entry.cost),
      orderMax(place, code),
    ]),
  );
}
