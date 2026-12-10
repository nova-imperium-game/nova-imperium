// The signals of the list „auffällige Spieler“ (#468, stage 1): the last 24
// hours, four signals, each against its threshold of the admin.
import { describe, expect, it } from 'vitest';
import { BOT_SETTINGS, botValues } from './bot-brake.ts';
import { BRAKE_ACTION, LIMIT_ACTION } from './bot-hints.ts';
import {
  LIST_SETTINGS,
  LIST_WINDOW_MS,
  reached,
  type Signals,
  signalLine,
  signalsOf,
  spreadOf,
} from './bot-list.ts';

const HOUR = 3600000;
const MOMENT = 1000 * 24 * HOUR;
const START = botValues(() => undefined);
const entryAt = (time: number, action = 'build') => ({ time, action });
/** Never in active play time. */
const away = () => false;
const quiet: Signals = {
  actions: 0,
  outsideShare: 0,
  limitHits: 0,
  lower: null,
  upper: null,
  activeHours: 0,
};

describe('the thresholds of the list', () => {
  it('are settings of the tab „Automatisierung“ with their starting values [V]', () => {
    for (const setting of LIST_SETTINGS)
      expect(BOT_SETTINGS).toContain(setting);
    expect(
      Object.fromEntries(
        LIST_SETTINGS.map((setting) => [
          setting.key,
          [setting.min, setting.def, setting.max],
        ]),
      ),
    ).toEqual({
      botListMinActions: [2, 50, 10000],
      botListOutsideShare: [1, 50, 100],
      botListLimitHits: [1, 3, 24],
      botListSpread: [0, 1, 60],
      botListHours: [1, 20, 24],
    });
  });
});

describe('the signals of a player', () => {
  it('count only the last 24 hours, the end included and the start not', () => {
    const from = MOMENT - LIST_WINDOW_MS;
    const signals = signalsOf(
      [entryAt(from), entryAt(from + 1), entryAt(MOMENT), entryAt(MOMENT + 1)],
      away,
      MOMENT,
    );
    expect(signals.actions).toBe(2);
  });

  it('count the hits of the limit apart and leave out the refusals of the brake', () => {
    const signals = signalsOf(
      [
        entryAt(MOMENT - 3000),
        entryAt(MOMENT - 2000, LIMIT_ACTION),
        entryAt(MOMENT - 1500, BRAKE_ACTION),
        entryAt(MOMENT - 1000, LIMIT_ACTION),
      ],
      away,
      MOMENT,
    );
    expect(signals).toMatchObject({ actions: 1, limitHits: 2, activeHours: 1 });
  });

  it('give the share outside active play time in whole percent', () => {
    const signals = signalsOf(
      [entryAt(MOMENT - 4000), entryAt(MOMENT - 3000), entryAt(MOMENT - 2000)],
      (time) => time <= MOMENT - 3000,
      MOMENT,
    );
    expect(signals.outsideShare).toBe(33);
    expect(signalsOf([], away, MOMENT).outsideShare).toBe(0);
  });

  it('give the middle half of the gaps and its width', () => {
    // Gaps of 1, 2, 3, 4 and 10 seconds: the middle half is 2 s to 4 s.
    const times = [0, 1000, 3000, 6000, 10000, 20000].map(
      (offset) => MOMENT - 30000 + offset,
    );
    const signals = signalsOf(
      times.map((time) => entryAt(time)),
      away,
      MOMENT,
    );
    expect([signals.lower, signals.upper]).toEqual([2, 4]);
    expect(spreadOf(signals)).toBe(2);
    expect(spreadOf(signalsOf([entryAt(MOMENT)], away, MOMENT))).toBeNull();
    expect(spreadOf({ ...quiet, lower: 1 })).toBeNull();
    expect(spreadOf({ ...quiet, upper: 1 })).toBeNull();
  });

  it('sort the actions before the gaps', () => {
    const times = [0, 1000, 3000, 6000, 10000, 20000].map(
      (offset) => MOMENT - 30000 + offset,
    );
    const signals = signalsOf(
      [...times].reverse().map((time) => entryAt(time)),
      away,
      MOMENT,
    );
    expect([signals.lower, signals.upper]).toEqual([2, 4]);
  });

  it('count the hours back from the moment, not from the full hour', () => {
    const moment = MOMENT + HOUR / 4;
    const actions = [0.4, 0.6].map((hours) => entryAt(moment - hours * HOUR));
    expect(signalsOf(actions, away, moment).activeHours).toBe(1);
  });

  it('count the hours of the window with an action', () => {
    const actions = [0, 0.5, 1, 5, 23.9].map((hours) =>
      entryAt(MOMENT - hours * HOUR),
    );
    expect(signalsOf(actions, away, MOMENT).activeHours).toBe(4);
  });
});

describe('the signals that reach their thresholds', () => {
  it('are none for a quiet player', () => {
    expect(reached(quiet, START)).toEqual([]);
  });

  it('are each signal at its threshold, and none just below it', () => {
    const many = { ...quiet, actions: 50 };
    expect(reached({ ...many, outsideShare: 50 }, START)).toEqual(['outside']);
    expect(reached({ ...many, outsideShare: 49 }, START)).toEqual([]);
    expect(reached({ ...quiet, limitHits: 3 }, START)).toEqual(['limit']);
    expect(reached({ ...quiet, limitHits: 2 }, START)).toEqual([]);
    expect(reached({ ...many, lower: 2, upper: 3 }, START)).toEqual(['rhythm']);
    expect(reached({ ...many, lower: 2, upper: 3.1 }, START)).toEqual([]);
    expect(reached({ ...quiet, activeHours: 20 }, START)).toEqual(['clock']);
    expect(reached({ ...quiet, activeHours: 19 }, START)).toEqual([]);
  });

  it('need the minimum of actions for the share and the rhythm only', () => {
    const scarce = {
      ...quiet,
      actions: 49,
      outsideShare: 100,
      lower: 1,
      upper: 1,
    };
    expect(reached(scarce, START)).toEqual([]);
    expect(
      reached({ ...scarce, limitHits: 3, activeHours: 24 }, START),
    ).toEqual(['limit', 'clock']);
  });

  it('take the starting value of a threshold the admin never saved', () => {
    const many = { ...quiet, actions: 50, lower: 2, upper: 3 };
    expect(reached({ ...many, limitHits: 3, activeHours: 20 }, {})).toEqual([
      'limit',
      'rhythm',
      'clock',
    ]);
    expect(reached({ ...quiet, limitHits: 2, activeHours: 19 }, {})).toEqual(
      [],
    );
  });

  it('follow the values of the admin', () => {
    const values = { ...START, botListLimitHits: 1, botListHours: 24 };
    expect(
      reached({ ...quiet, limitHits: 1, activeHours: 23 }, values),
    ).toEqual(['limit']);
  });

  it('come in a fixed order, all four at once', () => {
    const every = {
      actions: 50,
      outsideShare: 100,
      limitHits: 3,
      lower: 1,
      upper: 1,
      activeHours: 24,
    };
    expect(reached(every, START)).toEqual([
      'outside',
      'limit',
      'rhythm',
      'clock',
    ]);
  });
});

describe('the lines of the signals [V]', () => {
  const signals: Signals = {
    actions: 80,
    outsideShare: 75,
    limitHits: 4,
    lower: 1.5,
    upper: 2,
    activeHours: 22,
  };
  it('name the value and the threshold', () => {
    expect(
      (['outside', 'limit', 'rhythm', 'clock'] as const).map((signal) =>
        signalLine(signal, signals, START),
      ),
    ).toEqual([
      '75 % der Aktionen ohne aktive Spielzeit (ab 50 %)',
      '4 Treffer der Aktionsgrenze (ab 3)',
      'Sehr regelmäßiger Rhythmus: mittlere Hälfte der Abstände 1,5 s bis 2,0 s (höchstens 1 s breit)',
      'Aktiv in 22 von 24 Stunden (ab 20)',
    ]);
  });
});
