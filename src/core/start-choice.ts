// The start place of the player's choice (#400, okf/features/start-choice.md):
// at a new round and at registration the player chooses galaxy and system of
// the first planet instead of getting one. The rules live here (patterns,
// section 7): the settings of the round, the check of a chosen system and the
// actions a player without a planet may still send; the server turns the codes
// into German messages and draws the position.
import { switchSetting } from './live-switch.ts';
import type { RoundSetting } from './round.ts';
import {
  DISTANCE_EXPLAIN,
  DISTANCE_LABEL,
  HEADING,
  SWITCH_EXPLAIN,
  SWITCH_LABEL,
  distanceRefusal,
} from './start-choice-texts.ts';

/** The heading of these settings in the admin panel (#357). */
export const roundHeading = HEADING;

/** The minimum distance of two start planets in systems: the admin's range per round and the owner's default (owner, 2026-11-25, 99a). */
export const START_DISTANCE = { least: 0, most: 20, standard: 1 } as const;

/**
 * The switch (#579, switchSetting): off by default, so a running universe and
 * a round started without it place a home planet as before [V].
 */
const startSwitch = switchSetting({
  key: 'roundStartChoiceOn',
  name: 'startChoiceOn',
  label: SWITCH_LABEL,
  order: 580,
  def: 0,
  explain: { text: SWITCH_EXPLAIN },
});

export const roundSettings = [
  startSwitch.setting,
  {
    kind: 'number',
    key: 'roundStartDistance',
    name: 'startDistance',
    label: DISTANCE_LABEL,
    order: 590,
    min: START_DISTANCE.least,
    max: START_DISTANCE.most,
    def: START_DISTANCE.standard,
    refusal: distanceRefusal(START_DISTANCE.least, START_DISTANCE.most),
    live: true,
    shownWhen: { name: 'startChoiceOn', value: 1 },
    explain: { text: DISTANCE_EXPLAIN },
  },
] as const satisfies readonly RoundSetting[];

/** Whether the start choice is on in a round. */
export const startChoiceOn = startSwitch.isOn;

/** The actions a player without a planet may still send while the choice is on (the admin's actions are not asked). */
export const START_CHOICE_ACTIONS: ReadonlySet<string> = new Set([
  'chooseStart',
  'options',
]);

/** Whether `type` is refused for a player who has to choose a start place first. */
export const startChoiceRefuses = (type: string): boolean =>
  !START_CHOICE_ACTIONS.has(type);

/** The place of a planet, for the distance. */
interface Spot {
  g: number;
  s: number;
}

/** Why a system is refused. */
export type StartError = 'range' | 'close' | 'full';

/** Whether `value` is a whole number from 1 to `most`. */
const within = (value: unknown, most: number): value is number =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= 1 &&
  value <= most;

/**
 * Whether the system `galaxy`/`system` may be chosen: inside the universe, not
 * within `distance` systems of the same galaxy of another start planet
 * (`starts`), and with a free position (`freePositions`, counted by the
 * server). A distance of 0 is no limit; 1 refuses the same system.
 */
export function startError(input: {
  galaxy: unknown;
  system: unknown;
  galaxies: number;
  systems: number;
  distance: number;
  starts: readonly Spot[];
  freePositions: number;
}): StartError | null {
  const { galaxy, system } = input;
  if (!within(galaxy, input.galaxies) || !within(system, input.systems))
    return 'range';
  const tooClose = input.starts.some(
    (other) =>
      other.g === galaxy && Math.abs(other.s - system) < input.distance,
  );
  if (tooClose) return 'close';
  return input.freePositions > 0 ? null : 'full';
}
