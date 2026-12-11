// Abfangen (#444): its typed data, its own check of the flight, the launch on
// the server (target and times from the prey, the fuel of the stay), the
// arrival that starts the waiting, and every way an interception turns home.
import { describe, expect, it } from 'vitest';
import { HOUR_MS } from '../../../core/holding.ts';
import {
  INTERCEPT_END_TEXT,
  INTERCEPT_SEND_ERROR,
} from '../../../core/intercept-texts.ts';
import { holdFuel } from '../../../core/flight.ts';
import type {
  PreyFacts,
  SendFleet,
  SendTarget,
} from '../../../core/missions.ts';
import type { Fleet } from '../../../core/types.ts';
import { arrive } from '../../../server/game/arrival.ts';
import { runAction } from '../../../server/game/dispatch.ts';
import {
  preyFacts,
  recheckIntercepts,
} from '../../../server/game/intercept.ts';
import { auditFilter, events } from '../../../server/audit.ts';
import { meet } from '../../../server/game/intercept-battle.ts';
import { addMoon } from '../../../server/game/moons.ts';
import {
  type TestCtx,
  addPlanet,
  addUser,
  setClock,
  testCtx,
} from '../../../server/test-helpers.ts';
import { onHoldEnd } from './arrive.server.ts';
import * as rules from './rules.ts';
import { INTERCEPT_OFF_REFUSAL, MISSION_NAME, texts } from './texts.de.ts';

const HOME = { g: 1, s: 5, p: 4 };
const BERT = { g: 1, s: 7, p: 7 };
const CLEO = { g: 1, s: 9, p: 9 };

/**
 * Anna (Auspex-Lehre 9) at [1:5:4] with ships and a moon with a phalanx that
 * reaches the planets of Bert [1:7:7] and Cleo [1:9:9]; Cleo's transport flies
 * to Bert and lands in three hours. Everyone has points, so nobody is
 * protected.
 */
function world(): { context: TestCtx; prey: Fleet } {
  const context = testCtx();
  addUser(context, 'Anna', {
    research: { ['spy']: 9, energy: 14, computer: 3 },
  });
  addUser(context, 'Bert', { research: { energy: 14 } });
  addUser(context, 'Cleo', { research: { ['spy']: 9, energy: 14 } });
  const home = addPlanet(context, 'u_Anna', {
    ...HOME,
    ships: { recycler: 10 },
    ['res']: { m: 1e6, c: 1e6, d: 1e6 },
  });
  const moon = addMoon(context, home, 10, context.now());
  context.planets.save({ ...moon, ['b']: { moonbase: 1, phalanx: 3 } });
  addPlanet(context, 'u_Bert', { ...BERT });
  addPlanet(context, 'u_Cleo', { ...CLEO });
  context.admin.putSettings([
    ['roundInterceptOn', 1],
    ['roundInterceptLevel', 8],
  ]);
  const prey: Fleet = {
    id: 'prey1',
    owner: 'u_Cleo',
    from: 'p1_9_9',
    fromC: CLEO,
    to: 'p1_7_7',
    toC: BERT,
    mission: 'transport',
    ships: { recycler: 4 },
    cargo: { m: 10, c: 0, d: 0 },
    dep: context.now() - 1000,
    arr: context.now() + 3 * HOUR_MS,
    ret: context.now() + 6 * HOUR_MS,
    state: 'out',
    recalled: false,
    fuel: 3,
  };
  context.fleets.save(prey);
  return { context, prey };
}

/** Replaces the flight of Cleo: `save` keeps the mission, the owner, the target and the arrival of a stored fleet. */
const replace = (context: TestCtx, prey: Fleet): void => {
  context.fleets.delete(prey.id);
  context.fleets.save(prey);
};

const launch = (context: TestCtx, over: Record<string, unknown> = {}) =>
  runAction(context, 'u_Anna', {
    type: 'send',
    planet: 'p1_5_4',
    mission: 'intercept',
    ships: { recycler: 5 },
    // The target is the prey's, whatever is sent here.
    to: { g: 1, s: 1, p: 1 },
    ['pct']: 10,
    hold: 4,
    prey: 'prey1',
    ...over,
  } as never);

const refused = (context: TestCtx, over: Record<string, unknown> = {}) => {
  try {
    launch(context, over);
  } catch (error) {
    return (error as Error).message;
  }
  return null;
};

const reports = (context: TestCtx, account: string): string[] =>
  context.reports.ofPlayer(account).map((entry) => entry.title);

const fleetOf = (context: TestCtx): Fleet =>
  context.fleets.all().find((entry) => entry.mission === 'intercept')!;

describe('intercept', () => {
  it('has its data: to a flight, no cargo, returning, waiting for its prey, behind its switch', () => {
    expect(rules).toMatchObject({
      order: 140,
      target: 'flight',
      cargo: false,
      returns: true,
      silent: false,
      alertsGuild: false,
      holds: false,
      intercepts: true,
    });
    expect(rules.switch.name).toBe('interceptOn');
    expect(rules.switch.off).toBe(INTERCEPT_OFF_REFUSAL);
    expect(rules.switch.isOn({ interceptOn: 1 })).toBe(true);
    expect(rules.switch.isOn({})).toBe(false);
    expect(texts).toEqual({ n: 'Abfangen' });
    expect(MISSION_NAME).toBe('Abfangen');
  });
});

describe('the check of the flight (canSend)', () => {
  const fleet: SendFleet = {
    owner: 'u_Anna',
    from: 'p1_5_4',
    ships: { recycler: 1 },
    research: { ['spy']: 9 },
  };
  const prey = (over: Partial<PreyFacts> = {}): PreyFacts => ({
    flight: {
      id: 'prey1',
      owner: 'u_Cleo',
      mission: 'transport',
      state: 'out',
      to: 'p1_7_7',
      toC: BERT,
      arr: 10,
    },
    ownerSpy: 9,
    scanned: true,
    ...over,
  });
  const place = (over: Partial<SendTarget> = {}): SendTarget => ({
    planet: { id: 'p1_7_7', owner: 'u_Bert' },
    debris: false,
    protects: () => false,
    vacation: () => false,
    ally: () => false,
    round: { interceptLevel: 8 } as SendTarget['round'],
    prey: prey(),
    ...over,
  });

  it('lets a marked, scanned flight of another player be intercepted', () => {
    expect(rules.canSend(fleet, place())).toBeUndefined();
  });

  it('needs a flight, flying to this very place', () => {
    expect(rules.canSend(fleet, place({ prey: null }))).toBe('preyNone');
    expect(rules.canSend(fleet, place({ prey: undefined }))).toBe('preyNone');
    const elsewhere = prey();
    elsewhere.flight.to = 'p1_8_8';
    expect(rules.canSend(fleet, place({ prey: elsewhere }))).toBe('preyGone');
    expect(rules.canSend(fleet, place({ planet: null }))).toBe('preyGone');
  });

  it('refuses an own flight and a flight of an ally', () => {
    const ownFlight = prey();
    ownFlight.flight.owner = 'u_Anna';
    expect(rules.canSend(fleet, place({ prey: ownFlight }))).toBe('preyOwn');
    expect(rules.canSend(fleet, place({ ally: () => true }))).toBe('preyAlly');
    expect(rules.canSend(fleet, place({ ally: undefined }))).toBeUndefined();
  });

  it('needs the mark of the scan: kind, state, both levels and a phalanx that reaches it', () => {
    const attack = prey();
    attack.flight.mission = 'attack';
    expect(rules.canSend(fleet, place({ prey: attack }))).toBe('preyUnmarked');
    const back = prey();
    back.flight.state = 'back';
    expect(rules.canSend(fleet, place({ prey: back }))).toBe('preyUnmarked');
    expect(rules.canSend(fleet, place({ prey: prey({ ownerSpy: 10 }) }))).toBe(
      'preyUnmarked',
    );
    expect(rules.canSend({ ...fleet, research: { ['spy']: 7 } }, place())).toBe(
      'preyUnmarked',
    );
    expect(rules.canSend({ ...fleet, research: undefined }, place())).toBe(
      'preyUnmarked',
    );
    expect(
      rules.canSend(fleet, place({ prey: prey({ scanned: false }) })),
    ).toBe('preyUnmarked');
    // Without the rules of the round no level is reached.
    expect(rules.canSend(fleet, place({ round: undefined }))).toBe(
      'preyUnmarked',
    );
  });

  it('keeps the vacation mode and the noob protection of the flight owner as for an attack', () => {
    const asked: string[] = [];
    expect(
      rules.canSend(
        fleet,
        place({
          vacation: (owner) => {
            asked.push(owner);
            return true;
          },
        }),
      ),
    ).toBe('vacation');
    expect(asked).toEqual(['u_Cleo']);
    expect(rules.canSend(fleet, place({ protects: () => true }))).toBe(
      'protected',
    );
  });
});

describe('the launch on the server', () => {
  it('flies to the target of the prey and waits for it for the chosen time, paying the fuel of the stay', () => {
    const { context } = world();
    launch(context);
    const fleet = fleetOf(context);
    expect(fleet).toMatchObject({
      owner: 'u_Anna',
      from: 'p1_5_4',
      to: 'p1_7_7',
      toC: BERT,
      mission: 'intercept',
      prey: 'prey1',
      state: 'out',
      hold: 4 * HOUR_MS,
      ships: { recycler: 5 },
      cargo: { m: 0, c: 0, d: 0 },
    });
    expect(fleet.arr).toBeLessThan(context.fleets.get('prey1')!.arr);
    expect(fleet.ret).toBe(fleet.arr + 4 * HOUR_MS + (fleet.arr - fleet.dep));
    // The flight and the four hours of the stay (#55, D2).
    expect(fleet.fuel).toBeGreaterThan(holdFuel({ recycler: 5 }, 4));
    expect(context.planets.get('p1_5_4')!.ships.recycler).toBe(5);
    expect(context.fleets.get('prey1')!.state).toBe('out');
  });

  it('needs one of the holding times', () => {
    const { context } = world();
    expect(refused(context, { hold: undefined })).toBe(
      'Bitte eine Haltezeit auswählen.',
    );
    expect(refused(context, { hold: 3 })).toBe(
      'Bitte eine Haltezeit auswählen.',
    );
    expect(context.fleets.all().filter((entry) => entry.prey)).toEqual([]);
  });

  it('refuses a launch against no flight, an unknown id, and an id that is no string', () => {
    const { context } = world();
    expect(refused(context, { prey: undefined })).toBe(
      INTERCEPT_SEND_ERROR.preyNone,
    );
    expect(refused(context, { prey: 'nope' })).toBe(
      INTERCEPT_SEND_ERROR.preyNone,
    );
    expect(refused(context, { prey: 7 })).toBe(INTERCEPT_SEND_ERROR.preyNone);
  });

  it('refuses while the switch is off, in the words of the mission', () => {
    const { context } = world();
    context.admin.putSettings([['roundInterceptOn', 0]]);
    expect(refused(context)).toBe(INTERCEPT_OFF_REFUSAL);
  });

  it('refuses a flight that is no transport, one that flies back, and one of a better Auspex-Lehre, all with the same words', () => {
    for (const over of [
      { mission: 'attack' },
      { state: 'back' },
    ] as Partial<Fleet>[]) {
      const { context, prey } = world();
      replace(context, { ...prey, ...over });
      expect(refused(context), JSON.stringify(over)).toBe(
        over.state === 'back'
          ? INTERCEPT_SEND_ERROR.preyUnmarked
          : INTERCEPT_SEND_ERROR.preyUnmarked,
      );
    }
    const { context } = world();
    context.players.save({
      ...context.players.get('u_Cleo')!,
      research: { ['spy']: 12, energy: 14 },
    });
    expect(refused(context)).toBe(INTERCEPT_SEND_ERROR.preyUnmarked);
  });

  it('refuses when the level of the round is higher than the research, and when no own phalanx reaches the flight', () => {
    const { context } = world();
    context.admin.putSettings([['roundInterceptLevel', 10]]);
    expect(refused(context)).toBe(INTERCEPT_SEND_ERROR.preyUnmarked);
    const distant = world();
    distant.context.planets.save({
      ...distant.context.planets.get('m1_5_4')!,
      ['b']: { moonbase: 1, phalanx: 1 },
    });
    expect(refused(distant.context)).toBe(INTERCEPT_SEND_ERROR.preyUnmarked);
    const none = world();
    none.context.planets.save({
      ...none.context.planets.get('m1_5_4')!,
      ['b']: { moonbase: 1 },
    });
    expect(refused(none.context)).toBe(INTERCEPT_SEND_ERROR.preyUnmarked);
  });

  it('refuses a forged id of an own flight and of a friend’s flight', () => {
    const mine = world();
    replace(mine.context, { ...mine.prey, owner: 'u_Anna' });
    expect(refused(mine.context)).toBe(INTERCEPT_SEND_ERROR.preyOwn);
    const friend = world();
    friend.context.friends.request('u_Anna', 'u_Cleo');
    friend.context.friends.accept('u_Anna', 'u_Cleo');
    expect(refused(friend.context)).toBe(INTERCEPT_SEND_ERROR.preyAlly);
  });

  it('keeps the noob protection and the vacation mode of the flight owner', () => {
    const weak = world();
    weak.context.players.save({
      ...weak.context.players.get('u_Cleo')!,
      research: { ['spy']: 9 },
    });
    expect(refused(weak.context)).toBe(
      'Dieser Spieler steht unter Noobschutz.',
    );
    const resting = world();
    resting.context.players.save({
      ...resting.context.players.get('u_Cleo')!,
      vacation: resting.context.now() - 1,
    });
    expect(refused(resting.context)).toBe(
      'Dieser Spieler ist im Urlaubsmodus.',
    );
  });

  it('refuses a fleet that would not arrive before the transport, and a stay that does not reach it', () => {
    const early = world();
    replace(early.context, {
      ...early.prey,
      arr: early.context.now() + 1000,
    });
    expect(refused(early.context)).toBe(INTERCEPT_SEND_ERROR.preyTime);
    const long = world();
    replace(long.context, {
      ...long.prey,
      arr: long.context.now() + 40 * HOUR_MS,
    });
    expect(refused(long.context)).toBe(INTERCEPT_SEND_ERROR.preyStay);
    expect(long.context.fleets.all().filter((entry) => entry.prey)).toEqual([]);
  });

  it('is not offered by the fleet form: a launch without a flight in the target fits no mission', () => {
    const { context } = world();
    expect(refused(context, { prey: undefined })).toBe(
      INTERCEPT_SEND_ERROR.preyNone,
    );
  });
});

describe('the arrival', () => {
  /** Anna's interception is launched, and the clock stands at its arrival. */
  function waiting() {
    const state = world();
    launch(state.context);
    return { ...state, fleet: fleetOf(state.context) };
  }

  it('waits exactly until the transport lands, whatever time was chosen, and is due then', () => {
    const { context, fleet, prey } = waiting();
    arrive(context, fleet);
    const stored = context.fleets.get(fleet.id)!;
    expect(stored.state).toBe('hold');
    expect(stored.hold).toBe(prey.arr - fleet.arr);
    expect(stored.ret).toBe(prey.arr + (fleet.arr - fleet.dep));
    expect(context.fleets.due(prey.arr - 1).map((entry) => entry.id)).toEqual(
      [],
    );
    expect(context.fleets.due(prey.arr).map((entry) => entry.id)).toContain(
      fleet.id,
    );
    // It is no Halten: nobody holds at Bert's planet.
    expect(
      context.fleets.at('p1_7_7').filter((entry) => entry.state === 'hold'),
    ).toHaveLength(1);
    expect(reports(context, 'u_Anna')).toEqual([]);
    expect(reports(context, 'u_Bert')).toEqual([]);
  });

  it('turns home with a report when the transport is gone', () => {
    const { context, fleet } = waiting();
    context.fleets.delete('prey1');
    arrive(context, fleet);
    const stored = context.fleets.get(fleet.id)!;
    expect(stored).toMatchObject({
      state: 'back',
      ret: fleet.arr + (fleet.arr - fleet.dep),
    });
    expect(reports(context, 'u_Anna')).toEqual([
      'Abfangen abgebrochen [1:7:7]',
    ]);
    expect(context.reports.ofPlayer('u_Anna')[0]!.text).toContain(
      INTERCEPT_END_TEXT.gone,
    );
    expect(reports(context, 'u_Cleo')).toEqual([]);
  });

  it('turns home when the transport already lands elsewhere or has turned back', () => {
    const elsewhere = waiting();
    replace(elsewhere.context, { ...elsewhere.prey, to: 'p1_8_8' });
    arrive(elsewhere.context, elsewhere.fleet);
    expect(elsewhere.context.fleets.get(elsewhere.fleet.id)!.state).toBe(
      'back',
    );
    const back = waiting();
    back.context.fleets.save({ ...back.prey, state: 'back' });
    arrive(back.context, back.fleet);
    expect(back.context.fleets.get(back.fleet.id)!.state).toBe('back');
  });

  it('turns home with the reason when the switch is off, the owner became an ally, rests, or outgrew the scanner', () => {
    const cases: [string, (state: ReturnType<typeof waiting>) => void][] = [
      [
        INTERCEPT_END_TEXT.off,
        ({ context }) => context.admin.putSettings([['roundInterceptOn', 0]]),
      ],
      [
        INTERCEPT_END_TEXT.bond,
        ({ context }) => {
          context.friends.request('u_Anna', 'u_Cleo');
          context.friends.accept('u_Anna', 'u_Cleo');
        },
      ],
      [
        INTERCEPT_END_TEXT.vacation,
        ({ context }) =>
          context.players.save({
            ...context.players.get('u_Cleo')!,
            vacation: context.now() - 1,
          }),
      ],
      [
        INTERCEPT_END_TEXT.weaker,
        ({ context }) =>
          context.players.save({
            ...context.players.get('u_Cleo')!,
            research: { ['spy']: 12, energy: 14 },
          }),
      ],
      [
        INTERCEPT_END_TEXT.level,
        ({ context }) =>
          context.admin.putSettings([['roundInterceptLevel', 10]]),
      ],
    ];
    for (const [reason, change] of cases) {
      const state = waiting();
      change(state);
      arrive(state.context, state.fleet);
      expect(state.context.fleets.get(state.fleet.id)!.state, reason).toBe(
        'back',
      );
      expect(
        state.context.reports.ofPlayer('u_Anna')[0]!.text,
        reason,
      ).toContain(`abgebrochen: ${reason}.`);
    }
  });
});

describe('an interception that turns home on the way', () => {
  it('turns home at once, like a recall, when its transport is recalled by its owner', () => {
    const { context } = world();
    launch(context);
    const fleet = fleetOf(context);
    runAction(context, 'u_Cleo', { type: 'recall', id: 'prey1' } as never);
    const stored = context.fleets.get(fleet.id)!;
    expect(stored).toMatchObject({ state: 'back', recalled: true });
    expect(reports(context, 'u_Anna')).toEqual([
      'Abfangen abgebrochen [1:7:7]',
    ]);
    // The owner of the transport is told nothing.
    expect(reports(context, 'u_Cleo')).toEqual([]);
  });

  it('turns home, from where it waits, when its transport is recalled', () => {
    const { context, prey } = world();
    launch(context);
    const fleet = fleetOf(context);
    setClock(context, fleet.arr);
    arrive(context, fleet);
    runAction(context, 'u_Cleo', { type: 'recall', id: prey.id } as never);
    const stored = context.fleets.get(fleet.id)!;
    expect(stored.state).toBe('back');
    expect(stored.ret).toBe(fleet.arr + (fleet.arr - fleet.dep));
  });

  it('turns home at the check of the settings when the switch went off, and not before', () => {
    const { context } = world();
    launch(context);
    const fleet = fleetOf(context);
    recheckIntercepts(context);
    expect(context.fleets.get(fleet.id)!.state).toBe('out');
    context.admin.putSettings([['roundInterceptOn', 0]]);
    recheckIntercepts(context);
    expect(context.fleets.get(fleet.id)!.state).toBe('back');
    expect(context.reports.ofPlayer('u_Anna')[0]!.text).toContain(
      INTERCEPT_END_TEXT.off,
    );
    // A second check finds a fleet that flies home and leaves it alone.
    recheckIntercepts(context);
    expect(reports(context, 'u_Anna')).toHaveLength(1);
  });

  it('turns home when the admin raises the needed Auspex-Lehre in the settings', () => {
    const { context } = world();
    addUser(context, 'Ada', { admin: true });
    launch(context);
    const fleet = fleetOf(context);
    runAction(context, 'u_Ada', {
      type: 'settings',
      settings: { ...context.admin.universe(), roundInterceptLevel: 10 },
    } as never);
    expect(context.fleets.get(fleet.id)!.state).toBe('back');
  });

  it('keeps the fuel of the unused hours: it is not refunded', () => {
    const { context } = world();
    launch(context);
    const fleet = fleetOf(context);
    const fuel = fleet.fuel;
    context.admin.putSettings([['roundInterceptOn', 0]]);
    recheckIntercepts(context);
    expect(context.fleets.get(fleet.id)!.fuel).toBe(fuel);
  });
});

describe('the battle when the transport lands', () => {
  /** Anna's interception waits at Bert's planet with `ships`; Cleo's transport flies with `prey`. */
  function fight(
    hunters: Record<string, number>,
    ships: Record<string, number>,
    cargo = { m: 100, c: 50, d: 20 },
  ) {
    const { context, prey } = world();
    replace(context, { ...prey, ships, cargo });
    launch(context);
    const sent = fleetOf(context);
    context.fleets.save({ ...sent, ships: hunters });
    arrive(context, context.fleets.get(sent.id)!);
    meet(context, context.fleets.get(sent.id)!);
    return { context, sent };
  }

  it('lets the interceptors win and take the cargo, the transport is gone, debris lies at the target', () => {
    const { context, sent } = fight({ ['bs']: 3 }, { recycler: 4 });
    expect(context.fleets.get('prey1')).toBeNull();
    const home = context.fleets.get(sent.id)!;
    expect(home.state).toBe('back');
    expect(home.cargo).toEqual({ m: 100, c: 50, d: 20 });
    expect(context.debris.all()).toHaveLength(1);
    expect(reports(context, 'u_Anna')).toEqual(['Abfangen [1:7:7] – gewonnen']);
    expect(reports(context, 'u_Cleo')).toEqual([
      expect.stringContaining('wird von Anna abgefangen'),
    ]);
    // The recipient of the transport hears nothing.
    expect(reports(context, 'u_Bert')).toEqual([]);
    // No moon is rolled.
    expect(context.planets.get('m1_7_7')).toBeNull();
  });

  it('cuts the booty to the free hold and loses the rest', () => {
    const { context, sent } = fight(
      { ['bs']: 3 },
      { recycler: 4 },
      { m: 1e9, c: 0, d: 0 },
    );
    const cargo = context.fleets.get(sent.id)!.cargo;
    expect(cargo.m).toBeGreaterThan(0);
    expect(cargo.m).toBeLessThan(1e9);
    expect(context.fleets.get('prey1')).toBeNull();
  });

  it('lands the transport with its cargo cut when the interceptors lose, and they are gone', () => {
    const { context, sent } = fight({ recycler: 1 }, { ['bs']: 3 });
    expect(context.fleets.get(sent.id)).toBeNull();
    const prey = context.fleets.get('prey1')!;
    expect(prey.state).toBe('out');
    expect(prey.ships['bs']).toBeGreaterThan(0);
    expect(prey.cargo).toEqual({ m: 100, c: 50, d: 20 });
    expect(reports(context, 'u_Anna')).toEqual(['Abfangen [1:7:7] – verloren']);
  });

  it('fights at the end of its holding time through the mission', () => {
    const { context, prey } = world();
    replace(context, { ...prey, ships: { recycler: 4 } });
    launch(context);
    const sent = fleetOf(context);
    context.fleets.save({ ...sent, ships: { ['bs']: 3 } });
    arrive(context, context.fleets.get(sent.id)!);
    onHoldEnd(context, context.fleets.get(sent.id)!);
    expect(context.fleets.get('prey1')).toBeNull();
    expect(context.fleets.get(sent.id)!.state).toBe('back');
  });

  /** A second interception that waits for the same transport. */
  function second(context: TestCtx, sent: Fleet, over: Partial<Fleet>): Fleet {
    const other: Fleet = { ...sent, id: 'hunt2', ...over };
    context.fleets.save(other);
    return other;
  }

  it('reports to both sides with the facts of the battle and records it', () => {
    const { context, sent } = fight({ ['bs']: 3 }, { recycler: 4 });
    const prey = world().prey;
    const [mine] = context.reports.ofPlayer('u_Anna');
    expect(mine).toMatchObject({
      time: prey.arr,
      type: 'battle',
      name: 'Orbit',
      coords: BERT,
      attName: 'Anna',
      defName: 'Cleo',
      winner: 'att',
      attBefore: { ['bs']: 3 },
      defBefore: { recycler: 4 },
      defAfter: {},
      rebuilt: {},
      loot: { m: 100, c: 50, d: 20 },
      participants: ['u_Anna', 'u_Cleo'],
      attTech: { weapons: 0, shield: 0, armor: 0 },
      defTech: { weapons: 0, shield: 0, armor: 0 },
    });
    expect(mine).not.toHaveProperty('attackers');
    expect(context.debris.all()[0]).toMatchObject(mine!.debris as object);
    expect(context.reports.ofPlayer('u_Cleo')[0]).toMatchObject({
      type: 'battle',
      winner: 'att',
    });
    const audit = events(
      context,
      auditFilter({ action: 'battle' }, context.wall()),
    ) as { category: string; actor: string; target: string; detail: string }[];
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({
      category: 'system',
      actor: 'u_Anna',
      target: 'u_Cleo',
    });
    expect(JSON.parse(audit[0]!.detail)).toMatchObject({
      fleet: sent.id,
      prey: 'prey1',
      winner: 'att',
    });
  });

  it('fights together with every other interception that waits for the transport, and splits the booty by free hold', () => {
    const { context, prey } = world();
    replace(context, {
      ...prey,
      ships: { recycler: 4 },
      cargo: { m: 3000, c: 0, d: 0 },
    });
    launch(context);
    const sent = fleetOf(context);
    context.fleets.save({ ...sent, ships: { ['bs']: 1 } });
    arrive(context, context.fleets.get(sent.id)!);
    const friend = second(context, context.fleets.get(sent.id)!, {
      ships: { ['bs']: 2 },
    });
    meet(context, context.fleets.get(sent.id)!);
    const first = context.fleets.get(sent.id)!;
    const other = context.fleets.get(friend.id)!;
    expect(first.state).toBe('back');
    expect(other.state).toBe('back');
    expect(first.cargo.m + other.cargo.m).toBe(3000);
    expect(other.cargo.m).toBeGreaterThan(first.cargo.m);
    const [mine] = context.reports.ofPlayer('u_Anna');
    expect(mine).toMatchObject({
      attackers: [{ name: 'Anna', before: { ['bs']: 2 } }],
    });
    expect(context.reports.ofPlayer('u_Anna')).toHaveLength(1);
    expect(context.reports.ofPlayer('u_Cleo')).toHaveLength(1);
  });

  it('turns an interception home that may no longer go on, and the others still fight', () => {
    const { context, prey } = world();
    replace(context, { ...prey, ships: { recycler: 4 } });
    launch(context);
    const sent = fleetOf(context);
    context.fleets.save({ ...sent, ships: { ['bs']: 3 } });
    arrive(context, context.fleets.get(sent.id)!);
    addUser(context, 'Dora', { research: { ['spy']: 2 } });
    second(context, context.fleets.get(sent.id)!, { owner: 'u_Dora' });
    meet(context, context.fleets.get(sent.id)!);
    expect(context.fleets.get('hunt2')!.state).toBe('back');
    expect(reports(context, 'u_Dora')).toEqual([
      'Abfangen abgebrochen [1:7:7]',
    ]);
    expect(context.fleets.get('prey1')).toBeNull();
    expect(context.reports.ofPlayer('u_Anna')[0]).toMatchObject({
      winner: 'att',
    });
  });

  it('ignores interceptions of another transport and ones still on their way', () => {
    const { context, prey } = world();
    replace(context, { ...prey, ships: { recycler: 4 } });
    launch(context);
    const sent = fleetOf(context);
    arrive(context, context.fleets.get(sent.id)!);
    second(context, context.fleets.get(sent.id)!, {
      id: 'hunt3',
      prey: 'other',
    });
    second(context, context.fleets.get(sent.id)!, {
      id: 'hunt4',
      state: 'out',
    });
    meet(context, context.fleets.get(sent.id)!);
    expect(context.fleets.get('hunt3')!.state).toBe('hold');
    expect(context.fleets.get('hunt4')!.state).toBe('out');
    expect(context.reports.ofPlayer('u_Anna')[0]).not.toHaveProperty(
      'attackers',
    );
  });

  it('turns home with a report when the transport is gone or may no longer be taken, without a battle', () => {
    const { context, prey } = world();
    launch(context);
    const sent = fleetOf(context);
    arrive(context, context.fleets.get(sent.id)!);
    context.fleets.delete(prey.id);
    meet(context, context.fleets.get(sent.id)!);
    expect(context.fleets.get(sent.id)!.state).toBe('back');
    expect(reports(context, 'u_Anna')).toEqual([
      'Abfangen abgebrochen [1:7:7]',
    ]);
    expect(context.reports.ofPlayer('u_Anna')[0]!.text).toContain(
      INTERCEPT_END_TEXT.gone,
    );
    const dark = world();
    launch(dark.context);
    const mine = fleetOf(dark.context);
    arrive(dark.context, dark.context.fleets.get(mine.id)!);
    dark.context.admin.putSettings([['roundInterceptOn', 0]]);
    meet(dark.context, dark.context.fleets.get(mine.id)!);
    expect(dark.context.reports.ofPlayer('u_Anna')[0]!.text).toContain(
      INTERCEPT_END_TEXT.off,
    );
    expect(dark.context.fleets.get('prey1')!.state).toBe('out');
  });
});

describe('whether a scan of the own phalanx reaches the flight', () => {
  const REMOTE = { g: 1, s: 200, p: 1 };
  const NEAR = { place: 'p1_7_7', coords: BERT };
  const AWAY = { place: 'p1_200_1', coords: REMOTE };

  /** Cleo's flight from `from` to `to`; whether Anna's moon reaches either end. */
  function reached(
    start: { place: string; coords: typeof BERT },
    finish: { place: string; coords: typeof BERT },
  ): boolean | undefined {
    const { context, prey } = world();
    replace(context, {
      ...prey,
      from: start.place,
      fromC: start.coords,
      to: finish.place,
      toC: finish.coords,
    });
    return preyFacts(context, context.players.get('u_Anna')!, 'prey1')?.scanned;
  }

  it('does when either end is a foreign planet in range, and not when none is', () => {
    expect(reached(AWAY, NEAR)).toBe(true);
    expect(reached(NEAR, AWAY)).toBe(true);
    expect(reached(AWAY, AWAY)).toBe(false);
  });

  it('does not count an own planet or a place that is no planet', () => {
    expect(
      reached(AWAY, { place: 'p1_5_4', coords: { g: 1, s: 5, p: 4 } }),
    ).toBe(false);
    expect(reached(AWAY, { place: 'm1_7_7', coords: BERT })).toBe(false);
  });

  it('knows no flight for an id that is not a string or names nothing', () => {
    const { context } = world();
    const anna = context.players.get('u_Anna')!;
    expect(preyFacts(context, anna, 7)).toBeNull();
    expect(preyFacts(context, anna, 'nothing')).toBeNull();
    expect(preyFacts(context, anna, 'prey1')).toMatchObject({
      flight: { id: 'prey1', owner: 'u_Cleo', mission: 'transport' },
      scanned: true,
    });
  });

  it('turns every waiting interception home when its transport is recalled, and no other', () => {
    const { context, prey } = world();
    launch(context);
    const sent = fleetOf(context);
    context.fleets.save({
      ...sent,
      id: 'other1',
      prey: 'prey2',
    });
    runAction(context, 'u_Cleo', { type: 'recall', id: prey.id } as never);
    expect(context.fleets.get(sent.id)!.state).toBe('back');
    expect(context.fleets.get('other1')!.state).toBe('out');
  });
});
