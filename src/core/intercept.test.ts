// Intercepting transports (#444): the settings of the round and the two
// conditions of the mark (267c).
import { describe, expect, it } from 'vitest';
import {
  INTERCEPT_LEVEL,
  INTERCEPTABLE,
  interceptOn,
  markError,
  timeError,
  waitMs,
  roundHeading,
  roundSettings,
} from './intercept.ts';
import * as texts from './intercept-texts.ts';
import { levelRefusal } from './intercept-texts.ts';
import { scanFlights } from './phalanx.ts';
import type { Fleet } from './types.ts';

const flying = { mission: 'transport', state: 'out' } as const;
const levels = { scanner: 8, owner: 8, needed: 8 };

const fleet = (over: Partial<Fleet>): Fleet => ({
  id: 'f1',
  owner: 'u_Cleo',
  from: 'p1_9_9',
  fromC: { g: 1, s: 9, p: 9 },
  to: 'p1_7_7',
  toC: { g: 1, s: 7, p: 7 },
  mission: 'transport',
  ships: { recycler: 2 },
  cargo: { m: 1, c: 2, d: 3 },
  dep: 1,
  arr: 10,
  ret: 20,
  state: 'out',
  recalled: false,
  fuel: 3,
  ...over,
});

describe('the settings of „Transporte abfangen“', () => {
  it('has a switch that is off by default and a level of 8 from 1 to 30', () => {
    expect(roundHeading).toBe('Transporte abfangen');
    const [switchRow, level] = roundSettings;
    expect(switchRow).toMatchObject({
      key: 'roundInterceptOn',
      name: 'interceptOn',
      def: 0,
      onOff: true,
      live: true,
    });
    expect(level).toMatchObject({
      key: 'roundInterceptLevel',
      name: 'interceptLevel',
      min: 1,
      max: 30,
      def: 8,
      live: true,
      shownWhen: { name: 'interceptOn', value: 1 },
    });
    expect(INTERCEPT_LEVEL).toEqual({ least: 1, most: 30, standard: 8 });
    expect(level.refusal).toBe(levelRefusal(1, 30));
    expect(levelRefusal(1, 30)).toContain('1 bis 30');
  });

  it('reads a round without the value as off', () => {
    expect(interceptOn({})).toBe(false);
    expect(interceptOn({ interceptOn: 0 })).toBe(false);
    expect(interceptOn({ interceptOn: 1 })).toBe(true);
  });
});

describe('the mark of a scan (267c, 266a)', () => {
  it('lists only the transport as interceptable', () => {
    expect(INTERCEPTABLE).toEqual(['transport']);
  });

  it('marks a transport on its way out when both levels hold', () => {
    expect(markError(flying, levels)).toBeNull();
    expect(markError(flying, { scanner: 12, owner: 3, needed: 8 })).toBeNull();
  });

  it('marks no other kind of flight', () => {
    for (const mission of ['attack', 'spy', 'hold', 'deploy'] as const)
      expect(markError({ mission, state: 'out' }, levels)).toBe('kind');
  });

  it('marks no flight that holds or flies back', () => {
    expect(markError({ ...flying, state: 'back' }, levels)).toBe('state');
    expect(markError({ ...flying, state: 'hold' }, levels)).toBe('state');
  });

  it('needs the level of the round: one below it marks nothing', () => {
    expect(markError(flying, { scanner: 7, owner: 1, needed: 8 })).toBe(
      'level',
    );
    expect(markError(flying, { scanner: 8, owner: 1, needed: 8 })).toBeNull();
  });

  it('needs at least the Auspex-Lehre of the flight owner: a better one is not marked', () => {
    expect(markError(flying, { scanner: 9, owner: 10, needed: 8 })).toBe(
      'weaker',
    );
    expect(markError(flying, { scanner: 10, owner: 10, needed: 8 })).toBeNull();
  });
});

describe('the scan with a mark', () => {
  it('carries the id of a marked fleet as prey and of no other', () => {
    const fleets = [
      fleet({ id: 'a', arr: 10 }),
      fleet({ id: 'b', arr: 20, mission: 'attack' }),
    ];
    const flights = scanFlights(fleets, 'p1_7_7', (fleet) => fleet.id === 'a');
    expect(flights.map((flight) => flight.prey)).toEqual(['a', undefined]);
    expect(Object.hasOwn(flights[1]!, 'prey')).toBe(false);
    expect(
      scanFlights(fleets, 'p1_7_7').some((flight) => 'prey' in flight),
    ).toBe(false);
  });
});

describe('timeError', () => {
  it('needs an arrival strictly before the transport and a stay that reaches it', () => {
    expect(timeError({ arr: 10, hold: 5, preyArr: 11 })).toBeNull();
    expect(timeError({ arr: 10, hold: 1, preyArr: 11 })).toBeNull();
    expect(timeError({ arr: 10, hold: 0, preyArr: 11 })).toBe('preyStay');
    expect(timeError({ arr: 11, hold: 5, preyArr: 11 })).toBe('preyTime');
    expect(timeError({ arr: 12, hold: 5, preyArr: 11 })).toBe('preyTime');
  });

  it('waits from the arrival to the landing', () => {
    expect(waitMs(10, 25)).toBe(15);
  });
});

describe('the texts of the feature', () => {
  it('are the German words of the admin panel, the mission and its refusals', () => {
    expect(texts.HEADING).toBe('Transporte abfangen');
    expect(texts.SWITCH_LABEL).toBe('Transporte abfangen');
    expect(texts.LEVEL_LABEL).toBe('Abfangen ab Auspex-Lehre');
    expect(texts.SWITCH_EXPLAIN).toContain('Phalanx-Scan');
    expect(texts.LEVEL_EXPLAIN).toContain('Auspex-Lehre');
    expect(texts.INTERCEPT_OFF_REFUSAL).toBe(
      'Transporte abfangen ist in dieser Runde aus.',
    );
  });
});
