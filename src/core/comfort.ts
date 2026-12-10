// The switches of the comfort and interface features (#465, group „Komfort
// und Oberfläche“; okf/ops/feature-switches.md): the Lexicanum, Web Push, the
// cards of the overview, the marks of the menu, the cargo buttons and the
// Schnellwahl of the fleet form and the requirements of a list entry. Each is a live switch of
// `switchSetting`, „An“ in a universe without the key (261a). Off, the
// feature is hidden and its server part refuses or ignores it; its data stays
// (owner, 2026-12-01, #579). The words of the labels and explanations are a
// draft [V].
import {
  HEADING,
  LEXICANUM_EXPLAIN,
  LEXICANUM_LABEL,
  PUSH_EXPLAIN,
  PUSH_LABEL,
  CARDS_EXPLAIN,
  CARDS_LABEL,
  HINTS_EXPLAIN,
  HINTS_LABEL,
  CARGO_EXPLAIN,
  CARGO_LABEL,
  QUICK_EXPLAIN,
  QUICK_LABEL,
  REQUIREMENTS_EXPLAIN,
  REQUIREMENTS_LABEL,
} from './comfort-texts.ts';
import { switchSetting } from './live-switch.ts';
import type { RoundSetting } from './round.ts';

/** The heading of these settings in the admin panel (#357) [V]. */
export const roundHeading = HEADING;

/** The Lexicanum: its view, every „?“ and every link to it (client only). */
const lexicanumSwitch = switchSetting({
  key: 'roundLexicanumOn',
  explain: {
    text: LEXICANUM_EXPLAIN,
  },
  name: 'lexicanumOn',
  label: LEXICANUM_LABEL,
  order: 620,
});

/** Web Push: the boxes of the options, `/api/push/*` and the queue (#192). */
const pushSwitch = switchSetting({
  key: 'roundPushOn',
  explain: {
    text: PUSH_EXPLAIN,
  },
  name: 'pushOn',
  label: PUSH_LABEL,
  order: 630,
});

/** The cards „Läuft“, „Achtung“ and „Bereit“ of the overview (#189). */
const cardsSwitch = switchSetting({
  key: 'roundOverviewCardsOn',
  explain: {
    text: CARDS_EXPLAIN,
  },
  name: 'overviewCardsOn',
  label: CARDS_LABEL,
  order: 640,
  blocks: [
    {
      where: 'view:overview',
      part: 'the three cards of the phone overview (#189)',
    },
  ],
});

/** The marks of the menu entries (#426). */
const hintsSwitch = switchSetting({
  key: 'roundMenuHintsOn',
  explain: {
    text: HINTS_EXPLAIN,
  },
  name: 'menuHintsOn',
  label: HINTS_LABEL,
  order: 650,
  blocks: [{ where: 'frame', part: 'the marks of the menu entries (#426)' }],
});

/** The buttons „alles“ and „alles (gleichmäßig)“ of the fleet form (#240, #407). */
const cargoSwitch = switchSetting({
  key: 'roundCargoFillOn',
  explain: {
    text: CARGO_EXPLAIN,
  },
  name: 'cargoFillOn',
  label: CARGO_LABEL,
  order: 660,
  blocks: [
    {
      where: 'action:send',
      part: 'the cargo intent of the fill buttons (#407): the typed amounts load',
    },
    { where: 'view:fleet', part: 'the fill buttons of the cargo (#240)' },
  ],
});

/** The list „Schnellwahl“ of the fleet form and its last targets (#292). */
const quickSwitch = switchSetting({
  key: 'roundQuickTargetsOn',
  explain: {
    text: QUICK_EXPLAIN,
  },
  name: 'quickTargetsOn',
  label: QUICK_LABEL,
  order: 665,
  blocks: [
    {
      where: 'view:fleet',
      part: 'the quick choice of the target (#292)',
    },
    { where: 'action:send', part: 'the recording of the last targets (#292)' },
  ],
});

/** The requirements of a list entry, „Benötigt:“ and „Jetzt bauen“. */
const requirementsSwitch = switchSetting({
  key: 'roundRequirementsOn',
  explain: {
    text: REQUIREMENTS_EXPLAIN,
  },
  name: 'requirementsOn',
  label: REQUIREMENTS_LABEL,
  order: 670,
  blocks: [
    {
      where: 'view:buildings',
      part: 'the unmet requirements of a list entry',
    },
  ],
});

export const roundSettings = [
  lexicanumSwitch.setting,
  pushSwitch.setting,
  cardsSwitch.setting,
  hintsSwitch.setting,
  cargoSwitch.setting,
  quickSwitch.setting,
  requirementsSwitch.setting,
] as const satisfies readonly RoundSetting[];

/** Whether the round offers the Lexicanum. */
export const lexicanumOn = lexicanumSwitch.isOn;

/** Whether the round offers Web Push. */
export const pushOn = pushSwitch.isOn;

/** Whether the overview shows its cards. */
export const overviewCardsOn = cardsSwitch.isOn;

/** Whether the menu shows its marks. */
export const menuHintsOn = hintsSwitch.isOn;

/** Whether the fleet form fills the cargo by its buttons. */
export const cargoFillOn = cargoSwitch.isOn;

/** Whether the fleet form offers the Schnellwahl and the server records targets. */
export const quickTargetsOn = quickSwitch.isOn;

/** Whether a list entry shows its requirements. */
export const requirementsOn = requirementsSwitch.isOn;
