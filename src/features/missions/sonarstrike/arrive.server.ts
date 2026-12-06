// A fleet that arrives at the position of a standing Auspex-Sondenschiff
// fights the ship alone (#782, okf/features/auspex-probe-ship.md; owner,
// 2026-12-04 and 2026-12-06): no loot, no Trümmerfeld, no rebuilding. A ship
// that falls is gone with its probes; one that survives stands on as before.
// Both owners get a battle report; the fleet flies home with its survivors.
import { WON } from '../../../server/game/fight.ts';
import { type PartiesResult, battleOf } from '../../../core/battle.ts';
import { countUnits } from '../../../core/flight.ts';
import { SONAR_STRIKE } from '../../../core/sonar-texts.ts';
import type { Fleet, Levels } from '../../../core/types.ts';
import { record } from '../../../server/audit.ts';
import { type Ctx, addReport, coords } from '../../../server/game/context.ts';
import { playerOf, techAt, turnBack } from '../../../server/game/missions.ts';
import { sonarAt, unitsAt } from '../../../server/game/sonar.ts';

/** What the battle report of both sides shows: nobody loots, no Trümmerfeld, nothing rebuilt. */
const reportOf = (
  fleet: Fleet,
  owners: readonly [string, string],
  names: readonly [string, string],
  fought: {
    before: Levels;
    after: Levels;
    result: PartiesResult;
    tech: readonly [Levels, Levels];
  },
) => ({
  time: fleet.arr,
  type: 'battle' as const,
  participants: [...new Set(owners)],
  name: SONAR_STRIKE.place,
  coords: fleet.toC,
  attName: names[0],
  defName: names[1],
  rounds: fought.result.rounds,
  winner: fought.result.winner,
  attBefore: fleet.ships,
  attAfter: fought.result.att[0]!,
  defBefore: fought.before,
  defAfter: fought.after,
  rebuilt: {},
  debris: { m: 0, c: 0 },
  attTech: fought.tech[0],
  defTech: fought.tech[1],
});

/** Both reports, the attacker's and the ship owner's, with their own titles. */
function report(
  game: Ctx,
  fleet: Fleet,
  ship: Fleet,
  fought: Parameters<typeof reportOf>[3],
): void {
  const attacker = playerOf(game, fleet.owner).name;
  const body = reportOf(
    fleet,
    [fleet.owner, ship.owner],
    [attacker, playerOf(game, ship.owner).name],
    fought,
  );
  const place = coords(fleet.toC);
  const outcome = WON[fought.result.winner];
  addReport(
    game,
    fleet.owner,
    { ...body, title: SONAR_STRIKE.attack(place, outcome) },
    { topic: 'fleet' },
  );
  addReport(
    game,
    ship.owner,
    { ...body, title: SONAR_STRIKE.contact(place, attacker) },
    { topic: 'attacked' },
  );
}

export function onArrive(game: Ctx, fleet: Fleet): void {
  const ship = sonarAt(game, fleet.to);
  // The arrival checked that a ship stands here (`fits`).
  if (!ship) return turnBack(game, fleet);
  const attacker = playerOf(game, fleet.owner);
  const defender = playerOf(game, ship.owner);
  const tech = [
    techAt(attacker, fleet.arr),
    techAt(defender, fleet.arr),
  ] as const;
  // The ship fights with the probes it has left at this moment.
  const before = unitsAt(ship, fleet.arr);
  const result = battleOf(
    [{ units: fleet.ships, tech: tech[0] }],
    [{ units: before, tech: tech[1] }],
    game.rng,
  );
  // A ship that falls is gone with its probes; one that survives is unharmed:
  // what it has left follows its run time, not the battle [V].
  const falls = !result.def[0]!.sonarship;
  if (falls) game.fleets.delete(ship.id);
  record(game, {
    category: 'system',
    action: 'battle',
    actor: fleet.owner,
    target: ship.owner,
    detail: {
      fleet: fleet.id,
      ship: ship.id,
      winner: result.winner,
      scheduled: fleet.arr,
    },
  });
  report(game, fleet, ship, {
    before,
    after: falls ? {} : before,
    result,
    tech,
  });
  const home = result.att[0]!;
  if (!countUnits(home)) return game.fleets.delete(fleet.id);
  turnBack(game, fleet, { ships: home });
}
