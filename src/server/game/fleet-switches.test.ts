// The switches of the fleet and moon features (#465, group 1;
// okf/ops/feature-switches.md): off, the missions are refused, and what runs
// ends at once with a full refund (owner, 2026-12-10).
import { describe, expect, it } from 'vitest';
import type { Cost, Fleet, Planet } from '../../core/types.ts';
import { addPlanet, addUser, testCtx, type TestCtx } from '../test-helpers.ts';
import { runAction } from './dispatch.ts';

const STRIKER = 'ipm';
const FIGHTER = 'lf';
const SILO = 'silo';
const GUARD = 'abm';

/** Anna with a planet, and Ada, the admin. */
function world() {
  const context = testCtx();
  const anna = addUser(context, 'Anna');
  addUser(context, 'Ada', { admin: true });
  addPlanet(context, anna.id);
  const home = context.planets.home(anna.id)!;
  return { context, anna, home };
}

/** Ada saves the settings with `over` changed, as the admin panel does. */
const settings = (context: TestCtx, over: Record<string, number>) =>
  runAction(context, 'u_Ada', {
    type: 'settings',
    settings: { ...context.admin.universe(), ...over },
  } as never);

/** A flight of Anna from her planet, out now. */
function flight(context: TestCtx, over: Partial<Fleet>): Fleet {
  const home = context.planets.home('u_Anna')!;
  const fleet: Fleet = {
    id: 'f1',
    owner: 'u_Anna',
    from: home.id,
    fromC: { g: home.g, s: home.s, p: home.p },
    to: 'p1_9_16',
    toC: { g: 1, s: 9, p: 16 },
    mission: 'expedition',
    ships: Object.fromEntries([[FIGHTER, 2]]),
    cargo: { m: 0, c: 0, d: 0 },
    dep: context.now() - 1000,
    arr: context.now() + 60_000,
    ret: context.now() + 120_000,
    state: 'out',
    recalled: false,
    fuel: 3,
    ...over,
  };
  context.fleets.save(fleet);
  return fleet;
}

/** A build of level 1 of `entry` on `place` that runs far into the future. */
function building(place: Planet, entry: string, cost: Cost): void {
  // The field names of the type Queue of the game (src/core/types.ts).
  const order = Object.fromEntries([
    ['key', entry],
    ['lvl', 1],
    ['start', 0],
    ['end', 9e9],
    ['cost', cost],
  ]);
  Object.assign(place, Object.fromEntries([['bq', order]]));
}

describe('the switches of the fleet and moon features (#465)', () => {
  it('turn a flight of an expedition home when they go off', () => {
    const { context } = world();
    flight(context, {});
    settings(context, { roundExpeditionsOn: 0 });
    const fleet = context.fleets.get('f1')!;
    expect(fleet.state).toBe('back');
    expect(fleet.recalled).toBe(true);
  });

  it('leave the flights of other missions as they are', () => {
    const { context } = world();
    flight(context, { mission: 'transport' });
    settings(context, { roundExpeditionsOn: 0 });
    expect(context.fleets.get('f1')!.state).toBe('out');
  });

  it('give missiles in flight back to their planet when missiles go off', () => {
    const { context, home } = world();
    flight(context, {
      mission: 'missile',
      ships: Object.fromEntries([[STRIKER, 3]]),
    });
    settings(context, { roundMissilesOn: 0 });
    expect(context.fleets.get('f1')).toBeNull();
    expect(context.planets.get(home.id)!.def[STRIKER]).toBe(3);
  });

  it('cancel the orders of missiles with their cost back when missiles go off', () => {
    const { context, home } = world();
    const place = context.planets.get(home.id)!;
    place.sq.push({ key: STRIKER, n: 2, unit: 60_000 });
    const before = { ...place.res };
    context.planets.save(place);
    settings(context, { roundMissilesOn: 0 });
    const after = context.planets.get(home.id)!;
    expect(after.sq).toEqual([]);
    expect(after.res.m).toBeGreaterThan(before.m);
  });

  it('leave a flight that already turns home as it is', () => {
    const { context } = world();
    const before = flight(context, { state: 'back' });
    settings(context, { roundExpeditionsOn: 0 });
    const fleet = context.fleets.get('f1')!;
    expect(fleet.ret).toBe(before.ret);
    expect(fleet.recalled).toBe(false);
  });

  it('turn the interceptions waiting for the flight home with it', () => {
    const { context } = world();
    const prey = flight(context, {});
    flight(context, {
      id: 'hunt',
      mission: 'intercept',
      prey: prey.id,
      ships: Object.fromEntries([['cruiser', 2]]),
    });
    settings(context, { roundExpeditionsOn: 0 });
    expect(context.fleets.get('hunt')!.state).toBe('back');
  });

  it('leave missiles in flight while only the expeditions go off', () => {
    const { context } = world();
    flight(context, {
      mission: 'missile',
      ships: Object.fromEntries([[STRIKER, 3]]),
    });
    settings(context, { roundExpeditionsOn: 0 });
    expect(context.fleets.get('f1')!.state).toBe('out');
  });

  it('return only flights of nothing but missiles, also without a home', () => {
    const { context, home } = world();
    flight(context, {
      mission: 'missile',
      ships: Object.fromEntries([
        [STRIKER, 1],
        [FIGHTER, 1],
      ]),
    });
    flight(context, { id: 'f2', mission: 'transport', ships: {} });
    flight(context, {
      id: 'f3',
      mission: 'missile',
      from: 'p1_9_9',
      ships: Object.fromEntries([[GUARD, 2]]),
    });
    settings(context, { roundMissilesOn: 0 });
    expect(context.fleets.get('f1')!.state).toBe('out');
    expect(context.fleets.get('f2')).not.toBeNull();
    expect(context.fleets.get('f3')).toBeNull();
    expect(context.planets.get(home.id)!.def[STRIKER]).toBeUndefined();
  });

  it('cancel the build of a Raketenkrypta and keep other builds and orders', () => {
    const { context, home } = world();
    const place = context.planets.get(home.id)!;
    const cost = [500, 300, 0] as const;
    building(place, SILO, cost);
    place.sq.push(
      { key: FIGHTER, n: 1, unit: 60_000 },
      { key: GUARD, n: 1, unit: 60_000 },
    );
    const before = place.res.m;
    context.planets.save(place);
    settings(context, { roundMissilesOn: 0 });
    const after = context.planets.get(home.id)!;
    expect(after.bq).toBeNull();
    expect(after.sq.map((order) => order.key)).toEqual([FIGHTER]);
    expect(after.res.m).toBeGreaterThan(before + 499);
  });

  it('keep the build of another entry', () => {
    const { context, home } = world();
    const place = context.planets.get(home.id)!;
    building(place, 'metal', [1, 0, 0]);
    context.planets.save(place);
    settings(context, { roundMissilesOn: 0 });
    expect(context.planets.get(home.id)!.bq?.key).toBe('metal');
  });

  it('refuse the Endzeit of the admin while it is off', () => {
    const { context } = world();
    settings(context, { roundEndzeitOn: 0 });
    expect(() =>
      runAction(context, 'u_Ada', { type: 'endzeit' } as never),
    ).toThrow('Endzeit');
  });
});
