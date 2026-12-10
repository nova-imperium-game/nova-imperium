// The switches of the fleet and moon features (#465, group „Flotten und
// Mond“; okf/ops/feature-switches.md): expeditions, Mondbruch, survey,
// missiles, the jump of the Warp-Tor and the Endzeit. Each is a live switch
// of `switchSetting`, „An“ in a universe without the key (261a). Moons,
// debris, harvesting and deploy are core (owner, 2026-11-28 and 2026-12-10).
// Off, the actions and missions are refused and hidden; what runs for the
// feature ends at once (owner, 2026-12-10): its fleets turn home, its orders
// are cancelled with the whole cost back.
import {
  HEADING,
  EXPEDITIONS_EXPLAIN,
  EXPEDITIONS_LABEL,
  MOONBREAK_EXPLAIN,
  MOONBREAK_LABEL,
  SURVEY_EXPLAIN,
  SURVEY_LABEL,
  MISSILES_EXPLAIN,
  MISSILES_LABEL,
  JUMP_GATE_EXPLAIN,
  JUMP_GATE_LABEL,
  ENDZEIT_EXPLAIN,
  ENDZEIT_LABEL,
} from './fleet-switches-texts.ts';
import { switchSetting } from './live-switch.ts';
import type { RoundSetting } from './round.ts';
import type { Universe } from './types.ts';

/** The heading of these settings in the admin panel (#357) [V]. */
export const roundHeading = HEADING;

/** The switch „Expeditionen“. */
export const expeditionsSwitch = switchSetting({
  key: 'roundExpeditionsOn',
  explain: { text: EXPEDITIONS_EXPLAIN },
  name: 'expeditionsOn',
  label: EXPEDITIONS_LABEL,
  order: 900,
});

/** The switch „Mondbruch“. */
export const moonbreakSwitch = switchSetting({
  key: 'roundMoonbreakOn',
  explain: { text: MOONBREAK_EXPLAIN },
  name: 'moonbreakOn',
  label: MOONBREAK_LABEL,
  order: 910,
});

/** The switch „Vermessung“. */
export const surveySwitch = switchSetting({
  key: 'roundSurveyOn',
  explain: { text: SURVEY_EXPLAIN },
  name: 'surveyOn',
  label: SURVEY_LABEL,
  order: 920,
});

/** The switch „Raketen“. */
export const missilesSwitch = switchSetting({
  key: 'roundMissilesOn',
  explain: { text: MISSILES_EXPLAIN },
  name: 'missilesOn',
  label: MISSILES_LABEL,
  order: 930,
});

/** The switch „Warp-Tor“. */
export const jumpGateSwitch = switchSetting({
  key: 'roundJumpGateOn',
  explain: { text: JUMP_GATE_EXPLAIN },
  name: 'jumpGateOn',
  label: JUMP_GATE_LABEL,
  order: 940,
});

/** The switch „Endzeit“. */
export const endzeitSwitch = switchSetting({
  key: 'roundEndzeitOn',
  explain: { text: ENDZEIT_EXPLAIN },
  name: 'endzeitOn',
  label: ENDZEIT_LABEL,
  order: 950,
});

export const roundSettings = [
  expeditionsSwitch.setting,
  moonbreakSwitch.setting,
  surveySwitch.setting,
  missilesSwitch.setting,
  jumpGateSwitch.setting,
  endzeitSwitch.setting,
] as const satisfies readonly RoundSetting[];

/**
 * Whether the round offers the Raketenkrypta, the Raketen and the
 * Abfangraketen (#465): from the universe, whose live rows carry the switch,
 * as the Handelsposten does (#375).
 */
export const missilesOfferedIn = (universe: Universe): boolean =>
  missilesSwitch.isOn({ missilesOn: universe.roundMissilesOn });
