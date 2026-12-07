// Abfangen (#444, okf/features/interception.md; owner, 2026-11-27 and
// 2026-11-30): a fleet flies to the target of a transport that a scan of the
// Auspex-Phalanx marked, arrives before it, waits there and fights the
// transport before it lands. It is offered while „Transporte abfangen“ is on
// in the round, and only from the scan: its target kind `flight` is never
// offered by the fleet form.
import { markError } from './marks.ts';
import { INTERCEPT_OFF_REFUSAL } from './texts.de.ts';
import type {
  PreyFacts,
  SendError,
  SendFleet,
  SendTarget,
  TargetKind,
} from '../../../core/missions.ts';

export const order = 140;
export const target: TargetKind = 'flight';
export const cargo = false;
export const returns = true;
export const silent = false;
export const alertsGuild = false;
/** It waits at the target but defends nothing: no Halten (#444). */
export const holds = false;
/** It waits for its prey for a holding time it chooses, burning fuel for it. */
export const intercepts = true;

const missionSwitch = {
  name: 'interceptOn',
  off: INTERCEPT_OFF_REFUSAL,
  // Off unless the admin turned it on (the default of the switch is 0).
  isOn: (round: { interceptOn?: number }) => (round.interceptOn ?? 0) === 1,
} as const;
export { missionSwitch as switch };

/** Who owns the flight: not the sender, and no ally of the sender. */
function ownerError(
  fleet: SendFleet,
  place: SendTarget,
  owner: string,
): SendError | undefined {
  if (owner === fleet.owner) return 'preyOwn';
  return place.ally?.(owner) ? 'preyAlly' : undefined;
}

/**
 * Whether a scan marks the flight for the sender (267c) and an own
 * Auspex-Phalanx reaches it: both levels, the kind and the state.
 */
function markedError(
  fleet: SendFleet,
  place: SendTarget,
  prey: PreyFacts,
): SendError | undefined {
  const marked = markError(prey.flight, {
    scanner: fleet.research?.spy ?? 0,
    owner: prey.ownerSpy,
    needed: place.round?.interceptLevel ?? Number.POSITIVE_INFINITY,
  });
  return marked || !prey.scanned ? 'preyUnmarked' : undefined;
}

/**
 * The checks of the flight itself, after the target kind: it is the one
 * flying to this place, a scan marks it (267c, and an own Auspex-Phalanx
 * reaches it), it is no flight of the sender or of an ally, and the noob
 * protection and the vacation of its owner hold as for an attack. The time
 * is checked by the server once the flight is computed (`timeError`).
 */
export function canSend(
  fleet: SendFleet,
  place: SendTarget,
): SendError | undefined {
  const { prey } = place;
  if (!prey) return 'preyNone';
  const { flight } = prey;
  if (flight.to !== place.planet?.id) return 'preyGone';
  const refusal =
    ownerError(fleet, place, flight.owner) ?? markedError(fleet, place, prey);
  if (refusal) return refusal;
  if (place.vacation(flight.owner)) return 'vacation';
  return place.protects(flight.owner) ? 'protected' : undefined;
}
