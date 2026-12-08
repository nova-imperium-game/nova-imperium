// Intercepting transports on the server (#444, okf/features/interception.md):
// which flights a scan marks as „Transport“. The rules are in
// src/core/intercept.ts; a flight of the scanner or of an ally is never
// marked, because it cannot be intercepted.
import { interceptOn, markError } from '../../core/intercept.ts';
import type { Fleet } from '../../core/types.ts';
import type { User } from '../db/repos/players.ts';
import type { Ctx } from './context.ts';
import { researchOf } from './actions.ts';
import { isAllyOf } from './holding.ts';
import { roundRules } from './round.ts';

/** The Auspex-Lehre of a player now. */
const spyOf = (context: Ctx, account: string): number => {
  const player = context.players.get(account);
  return player ? (researchOf(context, player).research.spy ?? 0) : 0;
};

/**
 * Whether the scan of `scanner` marks the flight `f` as „Transport“ (267c):
 * the switch is on, the flight is not the scanner's own and no ally's, and
 * `markError` finds both levels in order. Without the switch nothing is
 * marked.
 */
export function marks(context: Ctx, scanner: User): (fleet: Fleet) => boolean {
  const round = roundRules(context);
  if (!interceptOn(round)) return () => false;
  const scannerLevel = researchOf(context, scanner).research.spy ?? 0;
  return (fleet) =>
    fleet.owner !== scanner.id &&
    !isAllyOf(context, scanner.id, fleet.owner) &&
    markError(fleet, {
      scanner: scannerLevel,
      owner: spyOf(context, fleet.owner),
      needed: round.interceptLevel,
    }) === null;
}
