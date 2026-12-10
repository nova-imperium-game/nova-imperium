// The switches of the fleet and moon features (#465, group 1): live
// „An“/„Aus“ switches of `switchSetting`, „An“ by default, each with its
// words for the admin and its refusal.
import { describe, expect, it } from 'vitest';
import {
  endzeitSwitch,
  expeditionsSwitch,
  jumpGateSwitch,
  missilesOfferedIn,
  missilesSwitch,
  moonbreakSwitch,
  roundHeading,
  roundSettings,
  surveySwitch,
} from './fleet-switches.ts';
import {
  ENDZEIT_OFF,
  EXPEDITIONS_OFF,
  JUMP_GATE_OFF,
  MISSILES_OFF,
  MOONBREAK_OFF,
  SURVEY_OFF,
} from './fleet-switches-texts.ts';
import type { Universe } from './types.ts';

const SWITCHES = [
  ['expeditionsOn', 'roundExpeditionsOn', 'Expeditionen', expeditionsSwitch],
  ['moonbreakOn', 'roundMoonbreakOn', 'Mondbruch', moonbreakSwitch],
  ['surveyOn', 'roundSurveyOn', 'Vermessung', surveySwitch],
  ['missilesOn', 'roundMissilesOn', 'Raketen', missilesSwitch],
  ['jumpGateOn', 'roundJumpGateOn', 'Warp-Tor', jumpGateSwitch],
  ['endzeitOn', 'roundEndzeitOn', 'Endzeit', endzeitSwitch],
] as const;

describe('the switches of the fleet and moon features (#465)', () => {
  it('stand under their heading in this order, with their keys and labels', () => {
    expect(roundHeading).toBe('Flotten und Mond');
    expect(
      roundSettings.map((entry) => [entry.name, entry.key, entry.label]),
    ).toEqual(SWITCHES.map(([name, stored, label]) => [name, stored, label]));
    expect(roundSettings.map((entry) => entry.order)).toEqual([
      900, 910, 920, 930, 940, 950,
    ]);
  });

  it('are on by default and off at 0, each by its own value', () => {
    for (const [name, , , toggle] of SWITCHES) {
      expect(toggle.isOn({}), name).toBe(true);
      expect(toggle.isOn({ [name]: 1 }), name).toBe(true);
      expect(toggle.isOn({ [name]: 0 }), name).toBe(false);
      const others = Object.fromEntries(
        SWITCHES.filter(([other]) => other !== name).map(([other]) => [
          other,
          0,
        ]),
      );
      expect(toggle.isOn(others), name).toBe(true);
    }
  });

  it('offer the missiles by the live row of the universe', () => {
    const universe = (value?: number) =>
      ({ roundMissilesOn: value }) as unknown as Universe;
    expect(missilesOfferedIn(universe())).toBe(true);
    expect(missilesOfferedIn(universe(1))).toBe(true);
    expect(missilesOfferedIn(universe(0))).toBe(false);
  });

  it('explain each switch with what „Aus“ does, and word the refusals', () => {
    for (const entry of roundSettings) {
      expect(entry.explain.text, entry.name).toMatch(/Aus: \S/);
      expect(entry.explain.text.length, entry.name).toBeGreaterThan(40);
    }
    expect([
      EXPEDITIONS_OFF,
      MOONBREAK_OFF,
      SURVEY_OFF,
      MISSILES_OFF,
      JUMP_GATE_OFF,
      ENDZEIT_OFF,
    ]).toEqual([
      'Expeditionen sind in dieser Runde ausgeschaltet.',
      'Der Mondbruch ist in dieser Runde ausgeschaltet.',
      'Die Vermessung ist in dieser Runde ausgeschaltet.',
      'Raketen sind in dieser Runde ausgeschaltet.',
      'Das Warp-Tor ist in dieser Runde ausgeschaltet.',
      'Die Endzeit ist in dieser Runde ausgeschaltet.',
    ]);
  });
});
