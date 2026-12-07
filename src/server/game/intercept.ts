// Intercepting transports on the server (#444, okf/features/interception.md):
// which flights a scan marks as „Transport“, the facts of a launch against a
// flight, the arrival that starts the waiting, and the end of an
// interception that is no longer allowed. The rules are in
// src/core/intercept.ts and in the mission src/features/missions/intercept/;
// a flight of the scanner or of an ally is never marked, because it cannot be
// intercepted.
import {
  INTERCEPT_END_TEXT,
  INTERCEPT_REPORT_TITLE,
  abortText,
} from '../../core/intercept-texts.ts';
import { interceptOn, waitMs } from '../../core/intercept.ts';
import {
  type MarkError,
  markError,
} from '../../features/missions/intercept/marks.ts';
import { inPhalanxRange, phalanxLevel } from '../../core/phalanx.ts';
import { turnHomeAt } from '../../core/holding.ts';
import { placeName } from '../../core/moon.ts';
import type { PreyFacts } from '../../core/missions.ts';
import { parsePlaceId } from '../../core/place.ts';
import type { Fleet } from '../../core/types.ts';
import type { User } from '../db/repos/players.ts';
import { type Ctx, addReport, coords } from './context.ts';
import { researchOf } from './actions.ts';
import type { ServerFeature } from './feature.ts';
import { isAllyOf } from './holding.ts';
import { turnBack } from './missions.ts';
import { roundRules } from './round.ts';
import { inVacation } from './vacation.ts';

/** The Auspex-Lehre of a player now; an account that is gone has none. */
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

/**
 * Whether an Auspex-Phalanx of `account` reaches a foreign planet the flight
 * starts from or flies to: the scan that shows it could be made. The scan is
 * not remembered, so a launch needs this reach instead of a token (okf,
 * „Forged input“).
 */
function reaches(context: Ctx, account: string, flight: Fleet): boolean {
  const stages = [
    { place: flight.from, position: flight.fromC },
    { place: flight.to, position: flight.toC },
  ].filter(
    (stage) =>
      parsePlaceId(stage.place)?.kind === 'planet' &&
      context.planets.get(stage.place)?.owner !== account,
  );
  return context.planets
    .ofOwner(account)
    .some((moon) =>
      stages.some((stage) =>
        inPhalanxRange(moon, { ...stage.position }, phalanxLevel(moon)),
      ),
    );
}

/** What a launch of an Abfangen knows of the flight it names, or null when there is none. */
export function preyFacts(
  context: Ctx,
  user: User,
  preyId: unknown,
): PreyFacts | null {
  const flight = typeof preyId === 'string' ? context.fleets.get(preyId) : null;
  if (!flight) return null;
  return {
    flight: {
      id: flight.id,
      owner: flight.owner,
      mission: flight.mission,
      state: flight.state,
      to: flight.to,
      toC: flight.toC,
      arr: flight.arr,
    },
    ownerSpy: spyOf(context, flight.owner),
    scanned: reaches(context, user.id, flight),
  };
}

/** Why a running interception ends, by the words of the report. */
export type EndReason = keyof typeof INTERCEPT_END_TEXT;

/** The reason of a mark that no longer holds. */
const MARK_REASON: Record<MarkError, EndReason> = {
  kind: 'gone',
  state: 'gone',
  level: 'level',
  weaker: 'weaker',
};

/** The flight an interception waits for, if it is still on its way there. */
export const preyOf = (context: Ctx, fleet: Fleet): Fleet | null => {
  const prey = fleet.prey ? context.fleets.get(fleet.prey) : null;
  return prey && prey.state === 'out' && prey.to === fleet.to ? prey : null;
};

/**
 * Why the interception `fleet` may no longer go on, or null: the switch is off,
 * the flight is gone, recalled or flies elsewhere, its owner is an ally or in
 * vacation now, or the Auspex-Lehre no longer lets the scan mark it
 * (okf/features/interception.md, „The transport changes course“).
 */
export function endReason(context: Ctx, fleet: Fleet): EndReason | null {
  const round = roundRules(context);
  if (!interceptOn(round)) return 'off';
  const prey = preyOf(context, fleet);
  if (!prey) return 'gone';
  if (isAllyOf(context, fleet.owner, prey.owner)) return 'bond';
  if (inVacation(context)(prey.owner)) return 'vacation';
  const marked = markError(prey, {
    scanner: spyOf(context, fleet.owner),
    owner: spyOf(context, prey.owner),
    needed: round.interceptLevel,
  });
  return marked ? MARK_REASON[marked] : null;
}

/** An interception turns home at `at` and its owner reads why (the report „Abfangen abgebrochen“). */
export function abort(
  context: Ctx,
  fleet: Fleet,
  reason: EndReason,
  moment: number = context.now(),
): void {
  turnBack(context, fleet, turnHomeAt(fleet, moment));
  const host = context.planets.get(fleet.to);
  const place = host
    ? `${placeName(host)} ${coords(fleet.toC)}`
    : coords(fleet.toC);
  addReport(
    context,
    fleet.owner,
    {
      time: moment,
      type: 'info',
      title: `${INTERCEPT_REPORT_TITLE} ${coords(fleet.toC)}`,
      participants: [fleet.owner],
      text: abortText(place, INTERCEPT_END_TEXT[reason]),
    },
    { topic: 'fleet' },
  );
}

/** Whether a fleet is an interception that flies to its target or waits there. */
const running = (fleet: Fleet): boolean =>
  fleet.prey !== undefined && (fleet.state === 'out' || fleet.state === 'hold');

/** The interceptions that wait for the flight `prey`, on their way or waiting. */
const hunters = (context: Ctx, prey: Fleet): Fleet[] =>
  context.fleets
    .at(prey.to)
    .filter((fleet) => running(fleet) && fleet.prey === prey.id);

/** The transport was recalled or is gone: every interception that waits for it turns home at once. */
export function abortFor(context: Ctx, prey: Fleet): void {
  for (const fleet of hunters(context, prey)) abort(context, fleet, 'gone');
}

/**
 * Checks every running interception again and turns home those that may no
 * longer go on. Called when the settings of the round change, at every pass
 * of the highscore and at the start of the server; the arrival checks again
 * too (no timer of its own [V]).
 */
export function recheckIntercepts(context: Ctx): void {
  for (const fleet of context.fleets.all().filter(running)) {
    const reason = endReason(context, fleet);
    if (reason) abort(context, fleet, reason);
  }
}

/**
 * The fleet arrived before its prey: it waits for it, exactly until the
 * transport lands (268a), whatever holding time was chosen at the launch:
 * that time only had to reach so far. It is no Halten and defends nothing.
 */
export function startWaiting(context: Ctx, fleet: Fleet, prey: Fleet): void {
  const hold = waitMs(fleet.arr, prey.arr);
  fleet.hold = hold;
  fleet.ret = fleet.arr + hold + (fleet.arr - fleet.dep);
  fleet.state = 'hold';
  context.fleets.save(fleet);
  // `save` keeps the holding time of the launch; this shortens it.
  context.fleets.setHold(fleet.id, hold);
}

export const serverFeature = {
  // The start checks every running interception, after an update too (#444).
  starts: [
    {
      order: 35,
      name: 'intercept check',
      start: ({ context }) => context.tx(() => recheckIntercepts(context)),
    },
  ],
} satisfies ServerFeature;
