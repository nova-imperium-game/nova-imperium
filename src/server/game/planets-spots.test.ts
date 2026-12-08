// Where a home planet goes (#400): the inner positions 4 to 12 first, a
// random free one of the pool, the number of tries of the random draw and the
// survey that the planet takes over. The draw is fixed through the generator.
import { describe, expect, it, vi } from 'vitest';
import { addPlanet, addUser, testCtx, type TestCtx } from '../test-helpers.ts';
import { placePlanet, placePlanetIn } from './planets.ts';

/** One galaxy with one system of 15 positions; only the positions in `free` stay free. */
function world(free: number[], draw: () => number = () => 0): TestCtx {
  const context = testCtx();
  context.admin.putSettings([
    ['galaxies', 1],
    ['systems', 1],
    ['positions', 15],
  ]);
  addUser(context, 'Anna');
  for (let position = 1; position <= 15; position++)
    if (!free.includes(position))
      addPlanet(context, 'u_Anna', { ['g']: 1, ['s']: 1, ['p']: position });
  Object.assign(context, { ['rng']: draw });
  return context;
}

const placed = (context: TestCtx): number =>
  placePlanetIn(context, 'u_Anna', 'Heim', 1, 1).p;

describe('placePlanetIn', () => {
  it('takes an inner position (4 to 12) while one is free', () => {
    expect(placed(world([1, 4]))).toBe(4);
    expect(placed(world([12, 14], () => 0.99))).toBe(12);
    expect(placed(world([3, 4, 13], () => 0.99))).toBe(4);
    expect(placed(world([1, 2, 5], () => 0))).toBe(5);
  });

  it('takes an outer position when no inner one is free', () => {
    expect(placed(world([1, 2, 14]))).toBe(1);
    expect(placed(world([3, 13], () => 0.99))).toBe(13);
  });

  it('draws the position by the generator over the whole pool', () => {
    expect(placed(world([4, 5, 6], () => 0.99))).toBe(6);
    expect(placed(world([4, 5, 6], () => 0.5))).toBe(5);
    expect(placed(world([4, 5, 6], () => 0))).toBe(4);
  });
});

describe('placePlanet', () => {
  it('draws 300 times and then gives up on a full universe', () => {
    let calls = 0;
    const context = world([], () => {
      calls++;
      return 0;
    });
    expect(() => placePlanet(context, 'u_Anna', 'Heim', 1)).toThrow(
      'Das Universum ist voll.',
    );
    expect(calls).toBe(600);
  });
});

describe('a home planet and the survey of its place', () => {
  it('takes over the values of a survey and deletes it', () => {
    const context = world([5]);
    const place = { ['g']: 1, ['s']: 1, ['p']: 5 };
    context.surveys.add({
      ['id']: 'v1',
      ...place,
      temp: 33,
      diameter: 9000,
      created: 1,
    });
    const remove = vi.spyOn(context.surveys, 'delete');
    const home = placed(context);
    expect(home).toBe(5);
    expect(remove).toHaveBeenCalledTimes(1);
    expect(context.surveys.get(place)).toBeNull();
  });

  it('deletes no survey where there is none', () => {
    const context = world([5]);
    const remove = vi.spyOn(context.surveys, 'delete');
    placed(context);
    expect(remove).not.toHaveBeenCalled();
  });
});
