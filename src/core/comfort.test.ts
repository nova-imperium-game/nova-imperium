// The switches of the comfort and interface features (#465, group 3):
// live „An“/„Aus“ switches of `switchSetting`, „An“ by default, each with its
// words for the admin.
import { describe, expect, it } from 'vitest';
import {
  cargoFillOn,
  lexicanumOn,
  menuHintsOn,
  overviewCardsOn,
  pushOn,
  quickTargetsOn,
  requirementsOn,
  roundHeading,
  roundSettings,
} from './comfort.ts';
import { PUSH_OFF } from './comfort-texts.ts';

const SWITCHES = [
  ['lexicanumOn', 'roundLexicanumOn', 'Lexicanum', lexicanumOn],
  ['pushOn', 'roundPushOn', 'Browser-Benachrichtigungen', pushOn],
  [
    'overviewCardsOn',
    'roundOverviewCardsOn',
    'Karten der Übersicht',
    overviewCardsOn,
  ],
  ['menuHintsOn', 'roundMenuHintsOn', 'Hinweise im Menü', menuHintsOn],
  ['cargoFillOn', 'roundCargoFillOn', 'Ladung automatisch füllen', cargoFillOn],
  [
    'quickTargetsOn',
    'roundQuickTargetsOn',
    'Schnellwahl der Ziele',
    quickTargetsOn,
  ],
  [
    'requirementsOn',
    'roundRequirementsOn',
    'Voraussetzungen anzeigen',
    requirementsOn,
  ],
] as const;

describe('the switches of the comfort and interface features (#465)', () => {
  it('stand under their heading in this order, with their keys and labels', () => {
    expect(roundHeading).toBe('Komfort und Oberfläche');
    expect(
      roundSettings.map((entry) => [entry.name, entry.key, entry.label]),
    ).toEqual(SWITCHES.map(([name, stored, label]) => [name, stored, label]));
    expect(roundSettings.map((entry) => entry.order)).toEqual([
      620, 630, 640, 650, 660, 665, 670,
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

  it('explain each switch with what „Aus“ does, and word the refusal of push', () => {
    for (const entry of roundSettings) {
      expect(entry.explain.text, entry.name).toMatch(/Aus: \S/);
      expect(entry.explain.text.length, entry.name).toBeGreaterThan(40);
    }
    expect(PUSH_OFF).toBe(
      'Browser-Benachrichtigungen sind in dieser Runde ausgeschaltet.',
    );
  });

  it('declare the parts they block where they have no action or view', () => {
    const blocked = Object.fromEntries(
      roundSettings.map((entry) => [
        entry.name,
        (('blocks' in entry ? entry.blocks : undefined) ?? []).map(
          (block) => block.where,
        ),
      ]),
    );
    expect(blocked).toEqual({
      lexicanumOn: [],
      pushOn: [],
      overviewCardsOn: ['view:overview'],
      menuHintsOn: ['frame'],
      cargoFillOn: ['action:send', 'view:fleet'],
      quickTargetsOn: ['view:fleet', 'action:send'],
      requirementsOn: ['view:buildings'],
    });
    for (const entry of roundSettings)
      for (const block of ('blocks' in entry ? entry.blocks : undefined) ?? [])
        expect(block.part.length, entry.name).toBeGreaterThan(10);
  });
});
