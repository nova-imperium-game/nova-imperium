// An Abfangen that arrives at the target of its prey waits there until the
// transport lands (#444, okf/features/interception.md; owner, 2026-11-27,
// 268a): it is rechecked first, and one that may no longer go on, or finds
// its transport gone, turns home with a report. The battle follows with the
// next part.
import type { Fleet } from '../../../core/types.ts';
import type { Ctx } from '../../../server/game/context.ts';
import {
  abort,
  endReason,
  preyOf,
  startWaiting,
} from '../../../server/game/intercept.ts';
import { meet } from '../../../server/game/intercept-battle.ts';

export function onArrive(context: Ctx, fleet: Fleet): void {
  const reason = endReason(context, fleet);
  if (reason) return abort(context, fleet, reason, fleet.arr);
  // No reason to end means the transport is still on its way (`endReason`).
  startWaiting(context, fleet, preyOf(context, fleet)!);
}

/** The transport lands in this moment: the waiting interceptors fight it. */
export function onHoldEnd(context: Ctx, fleet: Fleet): void {
  meet(context, fleet);
}
