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

export function onArrive(context: Ctx, fleet: Fleet): void {
  const reason = endReason(context, fleet);
  const prey = preyOf(context, fleet);
  if (reason || !prey)
    return abort(context, fleet, reason ?? 'gone', fleet.arr);
  startWaiting(context, fleet, prey);
}
