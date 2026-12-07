// Intercepting transports (#444, okf/features/interception.md): a scan of the
// Auspex-Phalanx marks a flight as „Transport“ when it can be intercepted.
// The rules live here (patterns, section 7): the settings of the round, the
// kinds of flight that can be intercepted and the two conditions of the mark
// (owner, 2026-11-27, 267c): the scanner's Auspex-Lehre reaches the level of
// the round and is at least that of the flight's owner. The server and the
// Sternenkarte both ask `markError`.
import { switchSetting } from './live-switch.ts';
import type { RoundSetting } from './round.ts';
import {
  HEADING,
  LEVEL_EXPLAIN,
  LEVEL_LABEL,
  SWITCH_EXPLAIN,
  SWITCH_LABEL,
  levelRefusal,
} from './intercept-texts.ts';
import type { Fleet, Mission } from './types.ts';

/** The heading of these settings in the admin panel (#357). */
export const roundHeading = HEADING;

/**
 * The level of the Auspex-Lehre from which a scan marks a transport: the
 * admin's range per round and the owner's value (Geklärt, 2026-11-30: 8).
 * The range 1 to 30 is [V].
 */
export const INTERCEPT_LEVEL = { least: 1, most: 30, standard: 8 } as const;

/**
 * The switch (#579, switchSetting): off by default, so a running universe is
 * unchanged and a release can carry the feature unfinished [V].
 */
const interceptSwitch = switchSetting({
  key: 'roundInterceptOn',
  name: 'interceptOn',
  label: SWITCH_LABEL,
  order: 600,
  def: 0,
  blocks: [{ ['in']: 'action:scan', part: 'the mark „Transport“ of a flight' }],
  explain: { text: SWITCH_EXPLAIN },
});

export const roundSettings = [
  interceptSwitch.setting,
  {
    kind: 'number',
    key: 'roundInterceptLevel',
    name: 'interceptLevel',
    label: LEVEL_LABEL,
    order: 610,
    min: INTERCEPT_LEVEL.least,
    max: INTERCEPT_LEVEL.most,
    def: INTERCEPT_LEVEL.standard,
    refusal: levelRefusal(INTERCEPT_LEVEL.least, INTERCEPT_LEVEL.most),
    live: true,
    shownWhen: { name: 'interceptOn', value: 1 },
    explain: { text: LEVEL_EXPLAIN },
  },
] as const satisfies readonly RoundSetting[];

/** Whether „Transporte abfangen“ is on in a round. */
export const interceptOn = interceptSwitch.isOn;

/**
 * The missions whose flights can be intercepted (266a): the transport. The
 * Börse adds its delivery here when it is built (#386).
 */
export const INTERCEPTABLE: readonly Mission[] = ['transport'];

/** Why a flight is not marked: its kind, its state, or one of the two levels. */
export type MarkError = 'kind' | 'state' | 'level' | 'weaker';

/**
 * Why a scan does not mark the flight, or null when it does (267c): only a
 * flight on its way out of an interceptable kind (it lands at its target, a
 * flight back carries nothing to take), and only when the scanner's
 * Auspex-Lehre `scanner` reaches `needed` and is at least `owner`, that of
 * the flight's owner.
 */
export function markError(
  flight: Pick<Fleet, 'mission' | 'state'>,
  levels: { scanner: number; owner: number; needed: number },
): MarkError | null {
  if (!INTERCEPTABLE.includes(flight.mission)) return 'kind';
  if (flight.state !== 'out') return 'state';
  if (levels.scanner < levels.needed) return 'level';
  return levels.scanner >= levels.owner ? null : 'weaker';
}

/**
 * Why an interception that arrives at `arr` and waits for `hold` ms cannot
 * meet the transport that lands at `preyArr`, or null: it must arrive
 * strictly before the transport (268a), and its holding time must reach the
 * transport's arrival, so the stay ends with the battle and is never a way
 * to park a fleet (okf/features/interception.md, abuse potential).
 */
export function timeError(times: {
  arr: number;
  hold: number;
  preyArr: number;
}): 'preyTime' | 'preyStay' | null {
  if (times.arr >= times.preyArr) return 'preyTime';
  return times.preyArr > times.arr + times.hold ? 'preyStay' : null;
}

/**
 * How long an interception that has arrived waits: until the transport
 * lands, which is where the battle happens (268a).
 */
export const waitMs = (arrival: number, preyArr: number): number =>
  preyArr - arrival;
