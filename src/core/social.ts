// The switches of the social and economy features (#465, group „Soziales und
// Wirtschaft“; okf/ops/feature-switches.md): the private messages, the
// vacation mode, the choice of the main planet, giving up a colony and the
// demolition. Each is a live switch of `switchSetting`, „An“ in a universe
// without the key (261a). Off, the actions are refused and the views hidden;
// what runs for the feature ends at once (owner, 2026-12-10): a vacation ends,
// a demolition is cancelled with its full cost back, a position lock no longer
// holds. Friends, the play time and the activity are core (owner, 2026-12-10).
import {
  ABANDON_EXPLAIN,
  ABANDON_LABEL,
  DEMOLITION_EXPLAIN,
  DEMOLITION_LABEL,
  HEADING,
  MAIN_EXPLAIN,
  MAIN_LABEL,
  PM_EXPLAIN,
  PM_LABEL,
  VACATION_EXPLAIN,
  VACATION_LABEL,
} from './social-texts.ts';
import { switchSetting } from './live-switch.ts';
import type { RoundSetting } from './round.ts';

/** The heading of these settings in the admin panel (#357) [V]. */
export const roundHeading = HEADING;

const pmSwitch = switchSetting({
  key: 'roundPrivateMessagesOn',
  explain: { text: PM_EXPLAIN },
  name: 'privateMessagesOn',
  label: PM_LABEL,
  order: 700,
});

const vacationSwitch = switchSetting({
  key: 'roundVacationOn',
  explain: { text: VACATION_EXPLAIN },
  name: 'vacationOn',
  label: VACATION_LABEL,
  order: 710,
});

const mainSwitch = switchSetting({
  key: 'roundMainPlanetOn',
  explain: { text: MAIN_EXPLAIN },
  name: 'mainPlanetOn',
  label: MAIN_LABEL,
  order: 720,
});

const abandonSwitch = switchSetting({
  key: 'roundAbandonOn',
  explain: { text: ABANDON_EXPLAIN },
  name: 'abandonOn',
  label: ABANDON_LABEL,
  order: 730,
});

const demolitionSwitch = switchSetting({
  key: 'roundDemolitionOn',
  explain: { text: DEMOLITION_EXPLAIN },
  name: 'demolitionOn',
  label: DEMOLITION_LABEL,
  order: 740,
});

export const roundSettings = [
  pmSwitch.setting,
  vacationSwitch.setting,
  mainSwitch.setting,
  abandonSwitch.setting,
  demolitionSwitch.setting,
] as const satisfies readonly RoundSetting[];

/** Whether the round offers the private messages. */
export const privateMessagesOn = pmSwitch.isOn;

/** Whether the round offers the vacation mode. */
export const vacationOn = vacationSwitch.isOn;

/** Whether the main planet can be changed in the round. */
export const mainPlanetOn = mainSwitch.isOn;

/** Whether a colony can be given up, and its position lock holds. */
export const abandonOn = abandonSwitch.isOn;

/** Whether the round offers the demolition. */
export const demolitionOn = demolitionSwitch.isOn;
