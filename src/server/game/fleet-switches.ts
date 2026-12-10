// What ends when a fleet or moon feature is switched off during a round
// (#465; owner, 2026-12-10: everything running ends at once with a full
// refund; okf/ops/feature-switches.md): the fleets of its missions turn home,
// missiles in flight go back into the stock of their planet, and the orders
// of the Raketenkrypta, the Raketen and the Abfangraketen are cancelled with
// their whole cost back. Called after every save of the settings.
import { missionRules } from '../../core/missions.ts';
import { missilesOfferedIn } from '../../core/fleet-switches.ts';
import type { Planet } from '../../core/types.ts';
import { cancelBuild, cancelOrder } from './actions.ts';
import { universe } from './context.ts';
import { recalledAt } from './fleet-actions.ts';
import { abortFor } from './intercept.ts';
import { roundRules } from './round.ts';

type Game = Parameters<typeof cancelBuild>[0];

/** The missile entries of the catalog, whose orders a switch-off cancels. */
const MISSILE_KEYS: ReadonlySet<string> = new Set(['silo', 'ipm', 'abm']);

/** Every flight out of a mission whose switch is off turns home at once. */
function turnHome(game: Game): void {
  const round = roundRules(game);
  const moment = game.now();
  for (const fleet of game.fleets.all()) {
    const gate = missionRules(fleet.mission)?.switch;
    if (fleet.state === 'back' || !gate || gate.isOn(round)) continue;
    fleet.ret = recalledAt(fleet, moment);
    fleet.state = 'back';
    fleet.recalled = true;
    game.fleets.save(fleet);
    abortFor(game, fleet);
  }
}

/** Missiles in flight go back into the stock of their planet (full refund). */
function returnMissiles(game: Game): void {
  for (const fleet of game.fleets.all()) {
    // A flight of missiles carries nothing but missiles.
    const keys = Object.keys(fleet.ships);
    if (!keys.length || !keys.every((unit) => MISSILE_KEYS.has(unit))) continue;
    const home = game.planets.get(fleet.from);
    if (home) {
      for (const [unit, count] of Object.entries(fleet.ships))
        home.def[unit] = (home.def[unit] ?? 0) + count;
      game.planets.save(home);
    }
    game.fleets.delete(fleet.id);
  }
}

/** The orders of the missile entries of one place, cancelled with their cost back. */
function cancelOrdersOf(game: Game, place: Planet): void {
  const owner = game.players.get(place.owner);
  if (!owner) return;
  if (place.bq && MISSILE_KEYS.has(place.bq.key))
    cancelBuild(game, owner, { planet: place.id });
  const orders = game.planets.get(place.id)?.sq ?? [];
  const missiles = orders.flatMap((order, index) =>
    MISSILE_KEYS.has(order.key) ? [{ index, entry: order.key }] : [],
  );
  for (const { index, entry } of missiles.reverse())
    cancelOrder(game, owner, {
      planet: place.id,
      // The wire name of the position in the list (cancelOrder).
      ['pos']: index,
      key: entry,
    });
}

/** The orders of the missile entries are cancelled with their cost back. */
function cancelMissileOrders(game: Game): void {
  for (const place of game.planets.all()) cancelOrdersOf(game, place);
}

/** Ends what runs for a fleet or moon feature that is off now (#465). */
export function endFleetFeaturesWhenOff(game: Game): void {
  turnHome(game);
  if (missilesOfferedIn(universe(game))) return;
  returnMissiles(game);
  cancelMissileOrders(game);
}
