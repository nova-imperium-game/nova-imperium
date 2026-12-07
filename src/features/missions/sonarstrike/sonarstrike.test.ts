// The attack on a standing Auspex-Sondenschiff (#782, okf/features/auspex-probe-ship.md;
// owner, 2026-12-06): offered and sent only to a position where a ship stands
// and the switch is on, a battle of the fleet against the ship alone without
// loot and without a Trümmerfeld, a report to both owners, and the fleet home.
import { describe, expect, it } from 'vitest';
import { stationOf } from '../../../core/sonar-station.ts';
import { missionsFor } from '../../../core/mission-fit.ts';
import { SONAR_OFF_REFUSAL, SONAR_STRIKE } from '../../../core/sonar-texts.ts';
import { onArrive } from './arrive.server.ts';
import * as rules from './rules.ts';
import { fitTarget } from '../../../client/logic/fleet-target.ts';
import { tick } from '../../../server/game/arrival.ts';
import { send } from '../../../server/game/fleet-actions.ts';
import { stateFor } from '../../../server/game/state.ts';
import {
  addPlanet,
  addUser,
  loose,
  queuedPushes,
  setClock,
  subscribePush,
  testCtx,
} from '../../../server/test-helpers.ts';

const BERT_HOME = { g: 1, s: 5, p: 4 };
const ANNA_HOME = { g: 1, s: 1, p: 5 };
const SPOT = { g: 1, s: 8, p: 9 };
const SPOT_ID = 'p1_8_9';

/** Bert's ship stands at [1:8:9]; Anna has 2 Todessterne and a probe at [1:1:5]. */
function world(enabled = true) {
  const game = testCtx();
  addUser(game, 'Anna', { research: { carto: 1 } });
  const bert = addUser(game, 'Bert', { research: { sonar: 1 } });
  const home = addPlanet(game, bert.id, {
    ...BERT_HOME,
    ships: { sonarship: 1, probe: 60 },
  });
  home.res.d = 500_000;
  game.planets.save(home);
  addPlanet(game, 'u_Anna', {
    ...ANNA_HOME,
    ships: { dstar: 2, probe: 1, colony: 1 },
  });
  if (enabled) game.admin.putSettings([['roundSonarOn', 1]]);
  send(
    game,
    game.players.get(bert.id)!,
    loose<'send'>({
      planet: 'p1_5_4',
      ships: { sonarship: 1 },
      to: SPOT,
      mission: 'sonar',
    }),
  );
  const ship = game.fleets.all().find((entry) => entry.mission === 'sonar')!;
  setClock(game, ship.arr);
  tick(game);
  return { game, ship: ship.id };
}

const strike = (
  game: ReturnType<typeof world>['game'],
  ships: Record<string, number> = { dstar: 1 },
  place = SPOT,
) =>
  send(
    game,
    game.players.get('u_Anna')!,
    loose<'send'>({
      planet: 'p1_1_5',
      ships,
      to: place,
      mission: 'sonarstrike',
    }),
  );

const reportsOf = (game: ReturnType<typeof world>['game'], owner: string) =>
  game.reports.ofPlayer(owner);

describe('the rules of the mission', () => {
  it('carries no cargo, is not silent and holds no position', () => {
    expect(rules.cargo).toBe(false);
    expect(rules.silent).toBe(false);
    expect(rules.holds).toBe(false);
  });
});

describe('sending the attack on a ship', () => {
  it('flies to the position of a standing ship', () => {
    const { game } = world();
    strike(game);
    expect(
      game.fleets.all().find((entry) => entry.mission === 'sonarstrike'),
    ).toMatchObject({ to: SPOT_ID, state: 'out', ships: { dstar: 1 } });
  });

  it('is refused where no ship stands, at a planet and while the switch is off', () => {
    const { game } = world();
    expect(() => strike(game, { dstar: 1 }, { g: 1, s: 8, p: 10 })).toThrow(
      'steht kein Auspex-Sondenschiff',
    );
    expect(() => strike(game, { dstar: 1 }, BERT_HOME)).toThrow(
      'steht kein Auspex-Sondenschiff',
    );
    game.admin.putSettings([['roundSonarOn', 0]]);
    expect(() => strike(game)).toThrow(SONAR_OFF_REFUSAL);
  });

  it('is refused for a ship that is still on its way', () => {
    const { game } = world();
    game.fleets.save({
      ...game.fleets.all().find((entry) => entry.mission === 'sonar')!,
      state: 'out',
    });
    expect(() => strike(game)).toThrow('steht kein Auspex-Sondenschiff');
  });
});

describe('the battle at the position', () => {
  it('destroys the ship with its probes, leaves no loot and no Trümmerfeld, and flies home', () => {
    const { game, ship } = world();
    const standing = game.fleets.get(ship)!;
    subscribePush(game, 'u_Anna');
    subscribePush(game, 'u_Bert');
    strike(game);
    const flight = game.fleets
      .all()
      .find((entry) => entry.mission === 'sonarstrike')!;
    setClock(game, flight.arr);
    tick(game);
    expect(game.fleets.get(ship)).toBeNull();
    expect(queuedPushes(game)).toEqual(
      expect.arrayContaining([
        { user: 'u_Anna', kind: 'messages', topic: 'fleet' },
        { user: 'u_Bert', kind: 'messages', topic: 'attacked' },
      ]),
    );
    expect(game.fleets.get(flight.id)).toMatchObject({
      state: 'back',
      ships: { dstar: 1 },
      cargo: { m: 0, c: 0, d: 0 },
    });
    expect(game.debris.get('d1_8_9')).toBeNull();
    // The probes the ship has left when the fleet arrives, after hours of operation.
    const left = stationOf(standing, flight.arr).probes;
    expect(left).toBeLessThan(50);
    const [mine] = reportsOf(game, 'u_Anna');
    expect(mine).toMatchObject({
      time: flight.arr,
      type: 'battle',
      title: SONAR_STRIKE.attack('[1:8:9]', 'gewonnen'),
      winner: 'att',
      name: SONAR_STRIKE.place,
      coords: SPOT,
      attName: 'Anna',
      defName: 'Bert',
      attBefore: { dstar: 1 },
      attAfter: { dstar: 1 },
      defBefore: { sonarship: 1, probe: left },
      defAfter: {},
      rebuilt: {},
      debris: { m: 0, c: 0 },
      participants: ['u_Anna', 'u_Bert'],
    });
    expect(mine).not.toHaveProperty('loot');
    expect(mine).toMatchObject({ rounds: expect.any(Number) });
    expect(mine).toMatchObject({
      attTech: expect.objectContaining({}),
      defTech: expect.objectContaining({}),
    });
    const [theirs] = reportsOf(game, 'u_Bert');
    expect(theirs).toMatchObject({
      type: 'battle',
      title: SONAR_STRIKE.contact('[1:8:9]', 'Anna'),
    });
    const battles = game.db
      .prepare(
        "SELECT detail, category, actor, target FROM audit_events WHERE action = 'battle'",
      )
      .all() as {
      detail: string;
      category: string;
      actor: string;
      target: string;
    }[];
    expect(battles).toHaveLength(1);
    expect(battles[0]).toMatchObject({
      category: 'system',
      actor: 'u_Anna',
      target: 'u_Bert',
    });
    expect(JSON.parse(battles[0]!.detail)).toMatchObject({
      fleet: flight.id,
      ship,
      winner: 'att',
    });
  });

  it('lets a ship that survives stand on, and the fleet flies home with what is left', () => {
    const { game, ship } = world();
    strike(game, { probe: 1 });
    const flight = game.fleets
      .all()
      .find((entry) => entry.mission === 'sonarstrike')!;
    setClock(game, flight.arr);
    tick(game);
    expect(game.fleets.get(ship)).toMatchObject({ state: 'hold' });
    expect(game.fleets.get(flight.id)).toMatchObject({
      state: 'back',
      ships: { probe: 1 },
    });
    expect(reportsOf(game, 'u_Anna')[0]).toMatchObject({
      winner: 'draw',
      defAfter: { sonarship: 1, probe: 50 },
    });
  });

  it('turns back at once when no ship is there any more, without a battle', () => {
    const { game, ship } = world();
    strike(game);
    const flight = game.fleets
      .all()
      .find((entry) => entry.mission === 'sonarstrike')!;
    game.fleets.delete(ship);
    onArrive(game, flight);
    expect(game.fleets.get(flight.id)).toMatchObject({ state: 'back' });
    for (const owner of ['u_Anna', 'u_Bert'])
      expect(
        reportsOf(game, owner).filter((entry) => entry.type === 'battle'),
      ).toEqual([]);
  });

  it('turns back with a report when the ship is gone on arrival', () => {
    const { game, ship } = world();
    strike(game);
    const flight = game.fleets
      .all()
      .find((entry) => entry.mission === 'sonarstrike')!;
    game.fleets.delete(ship);
    setClock(game, flight.arr);
    tick(game);
    expect(game.fleets.get(flight.id)).toMatchObject({ state: 'back' });
    expect(reportsOf(game, 'u_Anna')[0]).toMatchObject({
      title: 'Flotte kehrt um',
    });
  });
});

describe('what the browser offers', () => {
  it('offers the attack at a position of a ship that the state shows, and nowhere else', () => {
    const { game } = world();
    const state = stateFor(game, game.players.get('u_Anna')!) as never;
    const offered = (spot: typeof SPOT) =>
      missionsFor(
        { owner: 'u_Anna', from: 'p1_1_5' },
        fitTarget(state, { ...spot, kind: 'planet' }, game.now()),
      );
    expect(offered(SPOT)).toContain('sonarstrike');
    expect(offered({ g: 1, s: 8, p: 10 })).not.toContain('sonarstrike');
    expect(offered(BERT_HOME)).not.toContain('sonarstrike');
  });
});
