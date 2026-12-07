// The start place choice (#400, okf/features/start-choice.md): the switch,
// the reset and the registration without a planet, the choice itself, the
// refusal of every other action and what a player without a planet sees.
import { describe, expect, it } from 'vitest';
import { START_FIRST } from '../../core/start-choice-texts.ts';
import { DEFAULT_UNIVERSE } from '../../core/universe.ts';
import { addPlanet, addUser, testCtx, type TestCtx } from '../test-helpers.ts';
import { reset, saveSettings } from './admin.ts';
import type { StateShape } from '../../core/state/start-choice.ts';
import { EVENT_KIND } from '../../core/round-events.ts';
import { placePlanet } from './planets.ts';
import { writeRoundEvent } from './round-events.ts';
import { runAction } from './dispatch.ts';
import { roundRules } from './round.ts';
import { stateFor } from './state.ts';

/** Anna (admin) and Bert with a planet, the choice on after the reset; Cora and Dirk have none. */
function world(enabled = true, distance?: number): TestCtx {
  const context = testCtx();
  context.admin.putSettings([
    ['galaxies', 2],
    ['systems', 10],
    ['positions', 15],
  ]);
  const anna = addUser(context, 'Anna', { admin: true });
  addUser(context, 'Bert');
  addUser(context, 'Cora');
  addUser(context, 'Dirk');
  reset(context, anna, {
    startChoiceOn: enabled ? 1 : 0,
    ...(distance === undefined ? {} : { startDistance: distance }),
  });
  return context;
}

const choose = (
  context: TestCtx,
  name: string,
  galaxy: number,
  system: number,
) =>
  runAction(context, `u_${name}`, {
    type: 'chooseStart',
    g: galaxy,
    s: system,
  });

describe('a new round with the start choice on', () => {
  it('places no planet for a player and one for the admin', () => {
    const context = world();
    expect(context.planets.ofOwner('u_Bert')).toEqual([]);
    expect(context.planets.ofOwner('u_Cora')).toEqual([]);
    expect(context.planets.ofOwner('u_Anna')).toHaveLength(1);
  });

  it('keeps no planet through the reset', () => {
    const context = world(false);
    expect(context.planets.ofOwner('u_Bert')).toHaveLength(1);
    reset(context, context.players.get('u_Anna')!, { startChoiceOn: 1 });
    for (const name of ['Bert', 'Cora', 'Dirk'])
      expect(context.planets.ofOwner(`u_${name}`)).toEqual([]);
  });

  it('places a planet as before while the switch is off', () => {
    const context = world(false);
    for (const name of ['Bert', 'Cora', 'Dirk'])
      expect(context.planets.ofOwner(`u_${name}`)).toHaveLength(1);
    expect(roundRules(context).startChoiceOn).toBe(0);
  });

  it('places planets again after a reset that switches it off', () => {
    const context = world();
    reset(context, context.players.get('u_Anna')!, { startChoiceOn: 0 });
    expect(context.planets.ofOwner('u_Bert')).toHaveLength(1);
  });
});

describe('the choice', () => {
  it('puts the first planet into the chosen system, at a position of 4 to 12', () => {
    const context = world();
    const text = choose(context, 'Bert', 2, 7);
    const home = context.planets.home('u_Bert')!;
    expect([home.g, home.s]).toEqual([2, 7]);
    expect(home.p).toBeGreaterThanOrEqual(4);
    expect(home.p).toBeLessThanOrEqual(12);
    expect(home.name).toBe('Heimatplanet');
    expect(text).toContain(`${home.g}:${home.s}:${home.p}`);
  });

  it('gives the planet the start stock and a seat in the round', () => {
    const context = world();
    choose(context, 'Bert', 1, 3);
    const home = context.planets.home('u_Bert')!;
    expect(home.res.m).toBe(context.admin.universe().startMetal);
    expect(
      context.rounds.seatOf(roundRules(context).number, 'u_Bert'),
    ).not.toBeNull();
  });

  it('is final: a player with a planet cannot choose again', () => {
    const context = world();
    choose(context, 'Bert', 1, 3);
    expect(() => choose(context, 'Bert', 2, 8)).toThrow('schon gewählt');
    expect(context.planets.ofOwner('u_Bert')).toHaveLength(1);
    expect(() => choose(context, 'Anna', 2, 8)).toThrow('schon gewählt');
    expect(context.planets.ofOwner('u_Anna')).toHaveLength(1);
  });

  it('refuses the same system at the default distance of 1, the next one is fine', () => {
    const context = world();
    choose(context, 'Bert', 1, 3);
    expect(() => choose(context, 'Cora', 1, 3)).toThrow('zu nah');
    expect(context.planets.ofOwner('u_Cora')).toEqual([]);
    choose(context, 'Cora', 1, 4);
    expect(context.planets.home('u_Cora')!.s).toBe(4);
  });

  it('counts the planet of the admin as a start planet', () => {
    const context = world();
    const anna = context.planets.home('u_Anna')!;
    expect(() => choose(context, 'Bert', anna.g, anna.s)).toThrow('zu nah');
  });

  it('allows the same system with the distance 0 and refuses wider ones', () => {
    const open = world(true, 0);
    choose(open, 'Bert', 1, 3);
    choose(open, 'Cora', 1, 3);
    expect(open.planets.home('u_Cora')!.s).toBe(3);
    const wide = world(true, 3);
    choose(wide, 'Bert', 1, 5);
    expect(() => choose(wide, 'Cora', 1, 7)).toThrow('zu nah');
    choose(wide, 'Cora', 1, 8);
  });

  it('refuses a system outside the universe', () => {
    const context = world();
    expect(() => choose(context, 'Bert', 3, 1)).toThrow('gibt es nicht');
    expect(() => choose(context, 'Bert', 1, 11)).toThrow('gibt es nicht');
    expect(() => choose(context, 'Bert', 1, 'x' as never)).toThrow(
      'gibt es nicht',
    );
  });

  it('refuses a system without a free position', () => {
    const context = world(true, 0);
    for (let position = 1; position <= 15; position++)
      addPlanet(context, 'u_Anna', {
        g: 2,
        s: 9,
        p: position,
        name: `K${position}`,
      });
    expect(() => choose(context, 'Bert', 2, 9)).toThrow('kein Platz');
  });

  it('decides two choices for the last position: the second is refused', () => {
    const context = world(true, 0);
    for (let position = 1; position <= 14; position++)
      addPlanet(context, 'u_Anna', {
        g: 2,
        s: 9,
        p: position,
        name: `K${position}`,
      });
    choose(context, 'Bert', 2, 9);
    expect(context.planets.home('u_Bert')!.p).toBe(15);
    expect(() => choose(context, 'Cora', 2, 9)).toThrow('kein Platz');
  });

  it('is refused while the switch is off', () => {
    const context = world(false);
    context.planets.delete(context.planets.home('u_Bert')!.id);
    expect(() => choose(context, 'Bert', 1, 3)).toThrow('Startplatz-Wahl');
  });

  it('takes no position and no owner from the request', () => {
    const context = world();
    runAction(context, 'u_Bert', {
      type: 'chooseStart',
      g: 1,
      s: 3,
      p: 1,
      owner: 'u_Cora',
    });
    expect(context.planets.ofOwner('u_Cora')).toEqual([]);
    expect(context.planets.home('u_Bert')!.p).toBeGreaterThanOrEqual(4);
  });
});

describe('a player without a planet takes part nowhere', () => {
  it.each(['build', 'research', 'send', 'order', 'rename', 'read', 'abandon'])(
    'is refused the action %s',
    (type) => {
      const context = world();
      expect(() => runAction(context, 'u_Bert', { type })).toThrow(START_FIRST);
    },
  );

  it('may set options', () => {
    const context = world();
    expect(() => runAction(context, 'u_Bert', { type: 'options' })).not.toThrow(
      START_FIRST,
    );
  });

  it('sees only the choice and the rules of the round', () => {
    const context = world();
    const state = stateFor(context, context.players.get('u_Bert')!);
    expect(state.startChoice).toMatchObject({ distance: 1 });
    expect(state.planet).toBeNull();
    expect(state.fleets).toEqual([]);
    expect(state.galaxy).toEqual([]);
    expect(state.players).toEqual({});
    expect(state).not.toHaveProperty('guild');
  });

  it('sees the choice no more after choosing', () => {
    const context = world();
    choose(context, 'Bert', 1, 3);
    const state = stateFor(context, context.players.get('u_Bert')!);
    expect(state.startChoice).toBeNull();
    expect(state.planet).not.toBeNull();
  });

  it('is not listed for the others and gets no points', () => {
    const context = world();
    choose(context, 'Bert', 1, 3);
    const players = stateFor(context, context.players.get('u_Bert')!)
      .players as Record<string, { waiting?: true; points?: number }>;
    expect(players.u_Cora).toEqual({ name: 'Cora', waiting: true });
    expect(players.u_Bert!.waiting).toBeUndefined();
    expect(players.u_Anna!.waiting).toBeUndefined();
  });

  it('shows no planet of the player on any map', () => {
    const context = world();
    choose(context, 'Bert', 1, 3);
    const galaxy = stateFor(context, context.players.get('u_Bert')!).galaxy as {
      owner: string;
    }[];
    expect(galaxy.every((place) => place.owner !== 'u_Cora')).toBe(true);
  });

  it('does not list a waiting admin', () => {
    const context = world();
    choose(context, 'Bert', 1, 3);
    context.planets.delete(context.planets.home('u_Anna')!.id);
    const players = stateFor(context, context.players.get('u_Bert')!)
      .players as Record<string, { waiting?: true }>;
    expect(players.u_Anna!.waiting).toBeUndefined();
  });

  it('lets the admin act without a planet', () => {
    const context = world();
    context.planets.delete(context.planets.home('u_Anna')!.id);
    expect(() =>
      runAction(context, 'u_Anna', { type: 'settings', settings: {} }),
    ).not.toThrow(START_FIRST);
  });
});

describe('switching the choice off during the round', () => {
  it('gives every waiting player a random home planet and keeps the chosen ones', () => {
    const context = world();
    choose(context, 'Bert', 2, 7);
    const chosen = context.planets.home('u_Bert')!.id;
    const anna = context.players.get('u_Anna')!;
    saveSettings(context, anna, {
      settings: { ...DEFAULT_UNIVERSE, roundStartChoiceOn: 0 },
    });
    expect(roundRules(context).startChoiceOn).toBe(0);
    expect(context.planets.home('u_Bert')!.id).toBe(chosen);
    for (const name of ['Cora', 'Dirk'])
      expect(context.planets.ofOwner(`u_${name}`)).toHaveLength(1);
  });

  it('gives nobody a planet while the choice stays on', () => {
    const context = world();
    saveSettings(context, context.players.get('u_Anna')!, {
      settings: { ...DEFAULT_UNIVERSE, roundStartChoiceOn: 1 },
    });
    expect(context.planets.ofOwner('u_Cora')).toEqual([]);
  });
});

/** Round 1 with Bert and Cora playing, closed by the reset that turns the start choice on. */
function afterRoundOne(): TestCtx {
  const context = testCtx();
  context.admin.putSettings([
    ['galaxies', 2],
    ['systems', 10],
    ['positions', 15],
  ]);
  const anna = addUser(context, 'Anna', { admin: true });
  addUser(context, 'Bert');
  addUser(context, 'Cora');
  addUser(context, 'Dirk');
  placePlanet(context, 'u_Bert', 'Heim', 1);
  placePlanet(context, 'u_Cora', 'Heim', 2);
  reset(context, anna, { startChoiceOn: 1 });
  return context;
}

type Look = { startChoice: NonNullable<StateShape['startChoice']> };

describe('the battles of the look back', () => {
  /** Round 1 with one battle: Bert attacked Cora; an arrival without a battle counts for nobody. */
  function withBattle(): TestCtx {
    const context = testCtx();
    context.admin.putSettings([
      ['galaxies', 2],
      ['systems', 10],
      ['positions', 15],
    ]);
    const anna = addUser(context, 'Anna', { admin: true });
    addUser(context, 'Bert');
    addUser(context, 'Cora');
    addUser(context, 'Dirk');
    placePlanet(context, 'u_Bert', 'Heim', 1);
    placePlanet(context, 'u_Cora', 'Heim', 2);
    placePlanet(context, 'u_Dirk', 'Heim', 1);
    const seat = (name: string) => context.rounds.seatOf(1, `u_${name}`)!;
    const fleet = { mission: 'attack', fleet: 'f', from: 'a', to: 'b' };
    writeRoundEvent(context, EVENT_KIND.arrival, seat('Bert'), {
      ...fleet,
      target: seat('Cora'),
      battle: { rounds: 3 },
    });
    writeRoundEvent(context, EVENT_KIND.arrival, seat('Bert'), {
      ...fleet,
      target: seat('Dirk'),
    });
    reset(context, anna, { startChoiceOn: 1 });
    return context;
  }

  it('counts a battle for the attacker and for the defender, and nothing for a third player', () => {
    const context = withBattle();
    const battles = (name: string) =>
      (stateFor(context, context.players.get(`u_${name}`)!) as unknown as Look)
        .startChoice.lookBack!.yours!.battles;
    expect(battles('Bert')).toBe(1);
    expect(battles('Cora')).toBe(1);
    expect(battles('Dirk')).toBe(0);
  });
});

describe('the look back of the screen „Neue Runde“', () => {
  it('shows a player of the last round the own place and the best of it', () => {
    const context = afterRoundOne();
    const { startChoice } = stateFor(
      context,
      context.players.get('u_Bert')!,
    ) as unknown as Look;
    expect(startChoice.lookBack).toMatchObject({
      round: 1,
      yours: { among: 2, battles: 0, planets: 1 },
    });
    expect(startChoice.lookBack!.yours!.rank).toBeGreaterThanOrEqual(1);
    expect(
      startChoice.lookBack!.best.map((entry) => entry.name).sort(),
    ).toEqual(['Bert', 'Cora']);
  });

  it('shows a player who did not take part the best only', () => {
    const context = afterRoundOne();
    const { startChoice } = stateFor(
      context,
      context.players.get('u_Dirk')!,
    ) as unknown as Look;
    expect(startChoice.lookBack!.yours).toBeNull();
    expect(startChoice.lookBack!.best).toHaveLength(2);
  });

  it('shows nothing of the opponents but the best, with no account id', () => {
    const context = afterRoundOne();
    const state = stateFor(context, context.players.get('u_Bert')!);
    expect(JSON.stringify(state.startChoice)).not.toContain('u_');
  });

  it('has no look back before any round was closed', () => {
    const context = testCtx();
    addUser(context, 'Anna', { admin: true });
    const bert = addUser(context, 'Bert');
    context.admin.putSettings([['roundStartChoiceOn', 1]]);
    const { startChoice } = stateFor(context, bert) as unknown as Look;
    expect(startChoice.lookBack).toBeNull();
  });

  it('counts the players per galaxy, not the systems', () => {
    const context = afterRoundOne();
    choose(context, 'Bert', 2, 4);
    choose(context, 'Cora', 2, 6);
    const { startChoice } = stateFor(
      context,
      context.players.get('u_Dirk')!,
    ) as unknown as Look;
    const anna = context.planets.home('u_Anna')!;
    const expected = [1, 2].map((galaxy) => ({
      galaxy,
      players: (galaxy === 2 ? 2 : 0) + (anna.g === galaxy ? 1 : 0),
    }));
    expect(startChoice.galaxies).toEqual(expected);
  });
});
