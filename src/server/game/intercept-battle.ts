// The battle of an interception (#444, okf/features/interception.md; owner,
// 2026-11-27, 269a): when the transport lands, the interceptors that wait for
// it fight its ships, and only these; the winner takes the cargo as far as
// the free holds carry it, the debris lies at the target as after any battle
// (no moon roll), and the owner of the transport reads the battle too.
import { type PartiesResult, battleOf } from '../../core/battle.ts';
import { debrisOf, isEmpty } from '../../core/debris.ts';
import { capacity, countUnits } from '../../core/flight.ts';
import { dueAt } from '../../core/holding.ts';
import { INTERCEPT_BATTLE } from '../../core/intercept-texts.ts';
import { type Booty, booty } from '../../core/intercept-booty.ts';
import type { Fleet, Levels, Resources } from '../../core/types.ts';
import { record } from '../audit.ts';
import { type Ctx, addReport, coords } from './context.ts';
import { WON, addResources, total } from './fight.ts';
import { abort, endReason, preyOf } from './intercept.ts';
import { overhearBattle } from './sonar-overhear.ts';
import { playerOf, techAt, turnBack } from './missions.ts';

/** The interceptions that wait for the flight, still allowed to go on, the one that fights first leading; the others turn home. */
function fighters(context: Ctx, lead: Fleet, prey: Fleet): Fleet[] {
  const waiting = context.fleets
    .at(prey.to)
    .filter(
      (fleet) =>
        fleet.prey === prey.id &&
        fleet.state === 'hold' &&
        fleet.id !== lead.id,
    );
  const stay: Fleet[] = [lead];
  for (const fleet of waiting) {
    const reason = endReason(context, fleet);
    if (reason) abort(context, fleet, reason, dueAt(fleet));
    else stay.push(fleet);
  }
  return stay;
}

/** No cargo. */
const NO_CARGO: Resources = { m: 0, c: 0, d: 0 };

/** The survivors of party `index` of a battle result, none when it is missing. */
const left = (list: readonly Levels[], index: number): Levels =>
  list[index] ?? {};

/** The hold space an interceptor has left with the ships that survived. */
const freeSpace = (fleet: Fleet, ships: Levels): number =>
  Math.max(0, capacity(ships) - total(fleet.cargo));

/** The weapons, shield and armor levels of a player at the battle, as a report shows them. */
const techOf = (context: Ctx, owner: string, lead: Fleet): Levels => {
  const research = techAt(playerOf(context, owner), dueAt(lead));
  return {
    weapons: research.weapons ?? 0,
    shield: research.shield ?? 0,
    armor: research.armor ?? 0,
  };
};

/** What the battle report of both sides shows. */
function reportOf(
  context: Ctx,
  lead: Fleet,
  prey: Fleet,
  hunters: readonly Fleet[],
  result: PartiesResult,
  lost: Resources,
) {
  const owners = [...new Set(hunters.map((hunter) => hunter.owner))];
  const others = hunters.slice(1);
  return {
    time: dueAt(lead),
    type: 'battle' as const,
    participants: [...owners, prey.owner],
    name: INTERCEPT_BATTLE.place,
    coords: prey.toC,
    attName: playerOf(context, lead.owner).name,
    defName: playerOf(context, prey.owner).name,
    rounds: result.rounds,
    winner: result.winner,
    attBefore: lead.ships,
    attAfter: left(result.att, 0),
    defBefore: prey.ships,
    defAfter: left(result.def, 0),
    ...(others.length > 0 && {
      attackers: others.map((hunter, index) => ({
        name: playerOf(context, hunter.owner).name,
        before: hunter.ships,
        after: left(result.att, index + 1),
      })),
    }),
    attTech: techOf(context, lead.owner, lead),
    defTech: techOf(context, prey.owner, lead),
    rebuilt: {},
    loot: lost,
    debris: debrisOf([
      ...hunters.map((hunter, index) => ({
        before: hunter.ships,
        after: left(result.att, index),
      })),
      { before: prey.ships, after: left(result.def, 0) },
    ]),
  };
}

/** The reports: each interceptor's owner reads „Abfangen“, the owner of the transport „Feindkontakt“. */
function report(
  context: Ctx,
  body: ReturnType<typeof reportOf>,
  hunters: readonly Fleet[],
  prey: Fleet,
): void {
  const lead = hunters[0] ?? prey;
  const place = coords(prey.toC);
  const names = [
    ...new Set(hunters.map((hunter) => playerOf(context, hunter.owner).name)),
  ].join(', ');
  for (const owner of new Set(hunters.map((hunter) => hunter.owner)))
    addReport(
      context,
      owner,
      {
        ...body,
        title: INTERCEPT_BATTLE.attack(place, WON[body.winner]),
      },
      { topic: 'fleet' },
    );
  addReport(
    context,
    prey.owner,
    { ...body, title: INTERCEPT_BATTLE.contact(place, names) },
    { topic: 'attacked' },
  );
  overhearBattle(context, {
    place: prey.toC,
    time: body.time,
    participants: body.participants,
    outcome: WON[body.winner],
    rounds: body.rounds,
    attShips: lead.ships,
    defShips: prey.ships,
  });
}

/** The transport lands with what is left of it and its cargo, or is gone; every interceptor flies home with its survivors and its share. */
function settle(
  context: Ctx,
  prey: Fleet,
  hunters: readonly Fleet[],
  result: PartiesResult,
  share: Booty,
): void {
  const survivors = left(result.def, 0);
  if (countUnits(survivors) === 0) context.fleets.delete(prey.id);
  else context.fleets.save({ ...prey, ships: survivors, cargo: share.kept });
  hunters.forEach((hunter, index) => {
    const ships = left(result.att, index);
    if (!countUnits(ships)) return context.fleets.delete(hunter.id);
    turnBack(context, hunter, {
      ships,
      cargo: addResources(hunter.cargo, share.shares[index] ?? NO_CARGO),
    });
  });
}

/**
 * The transport lands in a moment: the interceptors that wait for it fight
 * its ships. A transport that is gone or no longer marked sends the leading
 * fleet home without a battle.
 */
export function meet(context: Ctx, lead: Fleet): void {
  const prey = preyOf(context, lead);
  const reason = endReason(context, lead);
  if (!prey || reason)
    return abort(context, lead, reason ?? 'gone', dueAt(lead));
  const hunters = fighters(context, lead, prey);
  const moment = dueAt(lead);
  const result = battleOf(
    hunters.map((hunter) => ({
      units: hunter.ships,
      tech: techAt(playerOf(context, hunter.owner), moment),
    })),
    [
      {
        units: prey.ships,
        tech: techAt(playerOf(context, prey.owner), moment),
      },
    ],
    context.rng,
  );
  const spaces = hunters.map((hunter, index) =>
    freeSpace(hunter, left(result.att, index)),
  );
  const survivors = left(result.def, 0);
  const share = booty(prey.cargo, result.winner, spaces, capacity(survivors));
  const lost = {
    m: prey.cargo.m - share.kept.m,
    c: prey.cargo.c - share.kept.c,
    d: prey.cargo.d - share.kept.d,
  };
  const body = reportOf(context, lead, prey, hunters, result, lost);
  if (!isEmpty(body.debris)) context.debris.add(prey.toC, body.debris);
  settle(context, prey, hunters, result, share);
  record(context, {
    category: 'system',
    action: 'battle',
    actor: lead.owner,
    target: prey.owner,
    detail: {
      fleet: lead.id,
      prey: prey.id,
      winner: result.winner,
      scheduled: moment,
    },
  });
  report(context, body, hunters, prey);
}
