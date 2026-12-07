// Places a new home planet: a random free position 4 to 12 in the wished
// galaxy, otherwise the first free position of the universe. A home planet
// has 163 fields, a colony a random number in the range of its position (#51).
// A surveyed position keeps the values of its survey (#190, D1).
import { colonyDiameter, HOME_DIAMETER } from '../../core/fields.ts';
import { placeId } from '../../core/place.ts';
import { rollTemp } from '../../core/survey.ts';
import type { Coords, Planet, Resources } from '../../core/types.ts';
import { type Ctx, fail, universe } from './context.ts';
import { START_ERROR } from '../../core/start-choice-texts.ts';
import { joinRound } from './round-events.ts';

const TRIES = 300;

function randomSpot(
  ctx: Ctx,
  gal: number,
  free: (c: Coords) => boolean,
): Coords | null {
  const u = universe(ctx);
  for (let i = 0; i < TRIES; i++) {
    const c = {
      g: gal,
      s: 1 + Math.floor(ctx.rng() * u.systems),
      p: 4 + Math.floor(ctx.rng() * 9),
    };
    if (free(c)) return c;
  }
  return null;
}

function firstSpot(ctx: Ctx, free: (c: Coords) => boolean): Coords | null {
  const u = universe(ctx);
  for (let g = 1; g <= u.galaxies; g++)
    for (let s = 1; s <= u.systems; s++)
      for (let p = 1; p <= u.positions; p++)
        if (free({ g, s, p })) return { g, s, p };
  return null;
}

/**
 * Whether a position is free for a new home planet: no planet stands on it and
 * no lock of a given-up colony holds there (#224, D2). The planets and the
 * locks that hold now are read once: a query for each position the fallback
 * walks past was thousands of them in a large universe (#671).
 */
function freeTest(context: Ctx): (spot: Coords) => boolean {
  const used = new Set(context.planets.all().map((planet) => planet.id));
  const locked = new Set(
    context.planets
      .locks(context.now())
      .map((lock) => placeId({ ...lock, kind: 'planet' })),
  );
  return (spot) => {
    const id = placeId({ ...spot, kind: 'planet' });
    return !used.has(id) && !locked.has(id);
  };
}

export function placePlanet(
  ctx: Ctx,
  owner: string,
  name: string,
  gal: number,
): Planet {
  const free = freeTest(ctx);
  const c =
    randomSpot(ctx, gal, free) ??
    firstSpot(ctx, free) ??
    fail('Das Universum ist voll.');
  return homeAt(ctx, owner, name, c);
}

/** The free positions of the system `galaxy`/`system`, from the same test as `placePlanet` (#400). */
export function freeInSystem(
  context: Ctx,
  galaxy: number,
  system: number,
): Coords[] {
  const free = freeTest(context);
  const spots: Coords[] = [];
  for (let position = 1; position <= universe(context).positions; position++)
    if (free({ g: galaxy, s: system, p: position }))
      spots.push({ g: galaxy, s: system, p: position });
  return spots;
}

/**
 * Places a home planet in the chosen system (#400, okf/features/start-choice.md):
 * a random free position 4 to 12, otherwise a random free one of the system.
 * The caller has checked that one is free.
 */
export function placePlanetIn(
  context: Ctx,
  owner: string,
  name: string,
  galaxy: number,
  system: number,
): Planet {
  const spots = freeInSystem(context, galaxy, system);
  const inner = spots.filter((spot) => spot.p >= 4 && spot.p <= 12);
  const pool = inner.length ? inner : spots;
  const chosen =
    pool[Math.floor(context.rng() * pool.length)] ?? fail(START_ERROR.full);
  return homeAt(context, owner, name, chosen);
}

function homeAt(
  context: Ctx,
  owner: string,
  name: string,
  spot: Coords,
): Planet {
  const config = universe(context);
  const home = createPlanet(
    context,
    owner,
    name,
    spot,
    context.now(),
    { m: config.startMetal, c: config.startCrystal, d: config.startDeuterium },
    HOME_DIAMETER,
  );
  // The first place of a player in the round: the seat and the baseline (#235).
  joinRound(context, owner, 'home', [home]);
  return home;
}

export function createPlanet(
  ctx: Ctx,
  owner: string,
  name: string,
  c: Coords,
  t: number,
  res: Resources,
  diameter?: number,
): Planet {
  // The values of a survey, which the position no longer needs (D1).
  const surveyed = ctx.surveys.get(c);
  if (surveyed) ctx.surveys.delete(c);
  const temp = surveyed?.temp ?? rollTemp(c.p, ctx.rng);
  const planet: Planet = {
    id: placeId({ ...c, kind: 'planet' }),
    owner,
    name,
    ...c,
    kind: 'planet',
    temp,
    diameter: diameter ?? surveyed?.diameter ?? colonyDiameter(c.p, ctx.rng),
    unlimited: false,
    res,
    b: {},
    ships: {},
    def: {},
    bq: null,
    sq: [],
    sqT: null,
    pct: {},
    t,
    created: t,
  };
  ctx.planets.save(planet);
  return planet;
}
