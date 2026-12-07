// The start place of the player's choice (#400, okf/features/start-choice.md).
// While the switch „Startplatz-Wahl“ is on, a new round and a registration
// place no home planet: the player chooses galaxy and system (`chooseStart`),
// the position is drawn on the server. Until then the player gets the lock
// screen of the choice and the dispatcher refuses every other action. The
// admin always gets a home planet [V]. The rules are in src/core/start-choice.ts.
import { startChoiceOn, startError } from '../../core/start-choice.ts';
import {
  HOME_NAME,
  START_CHOICE_OFF,
  START_CHOSEN,
  START_ERROR,
  started,
} from '../../core/start-choice-texts.ts';
import type { StateShape } from '../../core/state/start-choice.ts';
import type { Planet } from '../../core/types.ts';
import type { User } from '../db/repos/players.ts';
import type { Handler } from './actions.ts';
import { type Ctx, fail, universe } from './context.ts';
import type { ServerFeature, StatePart } from './feature.ts';
import { freeInSystem, placePlanet, placePlanetIn } from './planets.ts';
import { lookBackOf } from './round-report.ts';
import { roundRules } from './round.ts';

/** Whether the player has to choose a start place: the choice is on, the player is no admin and has no planet. */
export const mustChoose = (context: Ctx, account: User): boolean =>
  !account.admin &&
  startChoiceOn(roundRules(context)) &&
  context.planets.ofOwner(account.id).length === 0;

/**
 * The home planet of a player at a new round or at registration: none while
 * the choice is on (the player chooses), otherwise placed at random in the
 * wished galaxy as before.
 */
export function startPlanet(
  context: Ctx,
  account: Pick<User, 'id' | 'admin'>,
  name: string,
  galaxy: number,
): Planet | null {
  if (!account.admin && startChoiceOn(roundRules(context))) return null;
  return placePlanet(context, account.id, name, galaxy);
}

/** Players without a planet get a random home planet; run when the switch is switched off [V]. */
export function placeWaiting(context: Ctx): void {
  if (startChoiceOn(roundRules(context))) return;
  const galaxies = universe(context).galaxies;
  for (const player of context.players.all())
    if (context.planets.ofOwner(player.id).length === 0)
      placePlanet(
        context,
        player.id,
        HOME_NAME,
        1 + Math.floor(context.rng() * galaxies),
      );
}

/** The start planets that count for the minimum distance: the first planet of every player. */
const startsOf = (context: Ctx): { g: number; s: number }[] =>
  context.players.all().flatMap((player) => {
    const home = context.planets.home(player.id);
    return home ? [{ g: home.g, s: home.s }] : [];
  });

/** Chooses the system `data.g`/`data.s` for the first planet. */
const chooseStart: Handler<'chooseStart'> = (context, account, data, event) => {
  const { g: galaxy, s: system } = data;
  if (context.planets.ofOwner(account.id).length > 0) return fail(START_CHOSEN);
  const config = universe(context);
  const error = startError({
    galaxy,
    system,
    galaxies: config.galaxies,
    systems: config.systems,
    distance: roundRules(context).startDistance,
    starts: startsOf(context),
    freePositions: freeInSystem(context, galaxy, system).length,
  });
  if (error) return fail(START_ERROR[error]);
  const planet = placePlanetIn(context, account.id, HOME_NAME, galaxy, system);
  if (event) event.detail = { planet: planet.id };
  return started(planet.g, planet.s, planet.p);
};

/** What the choice screen needs: the distance, the players per galaxy and the look back. */
export const startChoiceOf = (
  context: Ctx,
  account: User,
): NonNullable<StateShape['startChoice']> => {
  const homes = context.players.all().flatMap((player) => {
    const home = context.planets.home(player.id);
    return home ? [home.g] : [];
  });
  return {
    distance: roundRules(context).startDistance,
    galaxies: [...Array(universe(context).galaxies).keys()].map((index) => ({
      galaxy: index + 1,
      players: homes.filter((galaxy) => galaxy === index + 1).length,
    })),
    lookBack: lookBackOf(context, account),
  };
};

export const serverFeature = {
  actions: { chooseStart },
  switch: { name: 'startChoiceOn', off: START_CHOICE_OFF },
  state: {
    // The next free ten above the highest (280).
    order: 290,
    keys: ['startChoice'],
    build: (context, account) => ({
      startChoice: mustChoose(context, account)
        ? startChoiceOf(context, account)
        : null,
    }),
  } satisfies StatePart<StateShape>,
} satisfies ServerFeature;
