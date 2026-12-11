// The switches of the social and economy features (#465, group 2): live
// „An“/„Aus“ switches of `switchSetting`, „An“ by default, each with its
// words for the admin and its refusal.
import { describe, expect, it } from 'vitest';
import {
  abandonOn,
  demolitionOn,
  mainPlanetOn,
  privateMessagesOn,
  roundHeading,
  roundSettings,
  vacationOn,
} from './social.ts';
import {
  ABANDON_OFF,
  DEMOLITION_OFF,
  MAIN_OFF,
  PM_OFF,
  VACATION_OFF,
  VACATION_OFF_NOTICE,
} from './social-texts.ts';

const SWITCHES = [
  [
    'privateMessagesOn',
    'roundPrivateMessagesOn',
    'Private Nachrichten',
    privateMessagesOn,
  ],
  ['vacationOn', 'roundVacationOn', 'Urlaubsmodus', vacationOn],
  ['mainPlanetOn', 'roundMainPlanetOn', 'Hauptplanet wechseln', mainPlanetOn],
  ['abandonOn', 'roundAbandonOn', 'Kolonie aufgeben', abandonOn],
  ['demolitionOn', 'roundDemolitionOn', 'Abriss', demolitionOn],
] as const;

describe('the switches of the social and economy features (#465)', () => {
  it('stand under their heading in this order, with their keys and labels', () => {
    expect(roundHeading).toBe('Soziales und Wirtschaft');
    expect(
      roundSettings.map((entry) => [entry.name, entry.key, entry.label]),
    ).toEqual(SWITCHES.map(([name, stored, label]) => [name, stored, label]));
    expect(roundSettings.map((entry) => entry.order)).toEqual([
      700, 710, 720, 730, 740,
    ]);
  });

  it('are on by default and off at 0, each by its own value', () => {
    for (const [name, , , isOn] of SWITCHES) {
      expect(isOn({}), name).toBe(true);
      expect(isOn({ [name]: 1 }), name).toBe(true);
      expect(isOn({ [name]: 0 }), name).toBe(false);
      const others = Object.fromEntries(
        SWITCHES.filter(([other]) => other !== name).map(([other]) => [
          other,
          0,
        ]),
      );
      expect(isOn(others), name).toBe(true);
    }
  });

  it('explain each switch with what „Aus“ does', () => {
    for (const entry of roundSettings) {
      expect(entry.explain.text, entry.name).toMatch(/Aus: \S/);
      expect(entry.explain.text.length, entry.name).toBeGreaterThan(40);
    }
  });

  it('word the refusals and the notice of an ended vacation', () => {
    expect([
      PM_OFF,
      VACATION_OFF,
      MAIN_OFF,
      ABANDON_OFF,
      DEMOLITION_OFF,
    ]).toEqual([
      'Private Nachrichten sind in dieser Runde ausgeschaltet.',
      'Der Urlaubsmodus ist in dieser Runde ausgeschaltet.',
      'Der Hauptplanet kann in dieser Runde nicht gewechselt werden.',
      'Kolonien können in dieser Runde nicht aufgegeben werden.',
      'Abriss ist in dieser Runde ausgeschaltet.',
    ]);
    expect(VACATION_OFF_NOTICE).toEqual({
      title: 'Urlaubsmodus beendet',
      text: 'Der Urlaubsmodus ist in dieser Runde ausgeschaltet worden. Dein Urlaub ist beendet.',
    });
  });
});
