// Which flights a scan marks „Transport“ (#444, okf/features/interception.md;
// owner, 2026-11-27, 266a, 267c). The rule belongs to the mission Abfangen;
// the server and the Sternenkarte ask it too.
import type { Fleet, Mission } from '../../../core/types.ts';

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
