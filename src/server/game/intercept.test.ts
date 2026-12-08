// The mark of the scan on the server (#444): a transport that can be
// intercepted carries its id; every condition of 267c, the switch, own and
// allied flights, the research of both players.
import { describe, expect, it } from 'vitest';
import type { Fleet } from '../../core/types.ts';
import { addPlanet, addUser, testCtx } from '../test-helpers.ts';
import { answerOf } from './actions.ts';
import { runAction } from './dispatch.ts';
import { addMoon } from './moons.ts';
import { saveSettings } from './admin.ts';
import { DEFAULT_UNIVERSE } from '../../core/universe.ts';

const MOON = 'm1_5_4';

/** Anna scans Bert's planet [1:7:7] from her moon; Cleo's planet is [1:9:9]. */
function world(research: { anna: number; cleo: number }, enabled = true) {
  const context = testCtx();
  const anna = addUser(context, 'Anna', {
    research: { ['spy']: research.anna },
  });
  const home = addPlanet(context, anna.id, { g: 1, s: 5, p: 4 });
  const moon = addMoon(context, home, 10, context.now());
  context.planets.save({
    ...moon,
    ['b']: { moonbase: 1, phalanx: 3 },
    ['res']: { m: 0, c: 0, d: 50000 },
  });
  addUser(context, 'Bert');
  addPlanet(context, 'u_Bert', { g: 1, s: 7, p: 7 });
  addUser(context, 'Cleo', { research: { ['spy']: research.cleo } });
  addPlanet(context, 'u_Cleo', { g: 1, s: 9, p: 9 });
  context.admin.putSettings([
    ['roundInterceptOn', enabled ? 1 : 0],
    ['roundInterceptLevel', 8],
  ]);
  return context;
}

let counter = 0;
const fleet = (over: Partial<Fleet> = {}): Fleet => ({
  id: `f${++counter}`,
  owner: 'u_Cleo',
  from: 'p1_9_9',
  fromC: { g: 1, s: 9, p: 9 },
  to: 'p1_7_7',
  toC: { g: 1, s: 7, p: 7 },
  mission: 'transport',
  ships: { recycler: 4 },
  cargo: { m: 10, c: 0, d: 0 },
  dep: 1_000_000,
  arr: 2_000_000,
  ret: 3_000_000,
  state: 'out',
  recalled: false,
  fuel: 12,
  ...over,
});

const prey = (context: ReturnType<typeof world>): (string | undefined)[] => {
  const answer = answerOf(
    runAction(context, 'u_Anna', {
      type: 'scan',
      planet: MOON,
      target: 'p1_7_7',
    }),
  );
  const { flights } = (
    answer.data as { scan: { flights: { prey?: string }[] } }
  ).scan;
  return flights.map((flight) => flight.prey);
};

describe('the mark of a scan on the server (#444)', () => {
  it('marks a transport when the switch is on and both levels hold', () => {
    const context = world({ anna: 9, cleo: 9 });
    context.fleets.save(fleet({ id: 't1' }));
    expect(prey(context)).toEqual(['t1']);
  });

  it('marks nothing while the switch is off, which is the default', () => {
    const context = world({ anna: 20, cleo: 1 }, false);
    context.fleets.save(fleet());
    expect(prey(context)).toEqual([undefined]);
  });

  it('marks nothing below the level of the round', () => {
    const context = world({ anna: 7, cleo: 1 });
    context.fleets.save(fleet());
    expect(prey(context)).toEqual([undefined]);
  });

  it('marks nothing of a player whose Auspex-Lehre is higher than the scanner’s', () => {
    const context = world({ anna: 9, cleo: 10 });
    context.fleets.save(fleet());
    expect(prey(context)).toEqual([undefined]);
  });

  it('marks no flight of another kind or one that flies back', () => {
    const context = world({ anna: 9, cleo: 1 });
    context.fleets.save(fleet({ mission: 'attack' }));
    context.fleets.save(fleet({ state: 'back' }));
    expect(prey(context)).toEqual([undefined, undefined]);
  });

  it('marks no flight of a friend', () => {
    const context = world({ anna: 9, cleo: 1 });
    context.friends.request('u_Anna', 'u_Cleo');
    context.friends.accept('u_Anna', 'u_Cleo');
    context.fleets.save(fleet());
    expect(prey(context)).toEqual([undefined]);
  });

  it('uses the level the admin sets', () => {
    const context = world({ anna: 9, cleo: 1 });
    context.admin.putSettings([['roundInterceptLevel', 10]]);
    context.fleets.save(fleet());
    expect(prey(context)).toEqual([undefined]);
    context.admin.putSettings([['roundInterceptLevel', 9]]);
    expect(prey(context)).toHaveLength(1);
  });
});

describe('the settings of the round and a running interception (#444)', () => {
  it('turns an interception home when the admin saves the settings with the switch off', () => {
    const context = world({ anna: 9, cleo: 9 });
    context.fleets.save(fleet({ id: 'trans' }));
    context.fleets.save(
      fleet({
        id: 'hunt',
        owner: 'u_Anna',
        from: 'p1_5_4',
        fromC: { g: 1, s: 5, p: 4 },
        mission: 'intercept',
        prey: 'trans',
        ships: { cruiser: 2 },
        cargo: { m: 0, c: 0, d: 0 },
      }),
    );
    const anna = { ...context.players.get('u_Anna')!, admin: true };
    saveSettings(context, anna, {
      settings: { ...DEFAULT_UNIVERSE, roundInterceptOn: 0 },
    });
    expect(context.fleets.get('hunt')!.state).toBe('back');
  });

  it('keeps it on its way while the switch stays on', () => {
    const context = world({ anna: 9, cleo: 9 });
    context.fleets.save(fleet({ id: 'trans' }));
    context.fleets.save(
      fleet({
        id: 'hunt',
        owner: 'u_Anna',
        from: 'p1_5_4',
        fromC: { g: 1, s: 5, p: 4 },
        mission: 'intercept',
        prey: 'trans',
        ships: { cruiser: 2 },
        cargo: { m: 0, c: 0, d: 0 },
      }),
    );
    const anna = { ...context.players.get('u_Anna')!, admin: true };
    saveSettings(context, anna, {
      settings: {
        ...DEFAULT_UNIVERSE,
        roundInterceptOn: 1,
        roundInterceptLevel: 8,
      },
    });
    expect(context.fleets.get('hunt')!.state).toBe('out');
  });
});
