import { describe, expect, it } from 'vitest';
import {
  START_CHOICE_ACTIONS,
  START_DISTANCE,
  startChoiceOn,
  startChoiceRefuses,
  startError,
} from './start-choice.ts';

const base = {
  galaxies: 3,
  systems: 10,
  distance: 1,
  starts: [{ g: 1, s: 5 }],
  freePositions: 4,
};

describe('the start place choice rules (#400)', () => {
  it('is off by default and on at 1', () => {
    expect(startChoiceOn({})).toBe(false);
    expect(startChoiceOn({ startChoiceOn: 1 })).toBe(true);
    expect(startChoiceOn({ startChoiceOn: 0 })).toBe(false);
  });

  it('keeps the range of the distance the owner decided (99a)', () => {
    expect(START_DISTANCE).toEqual({ least: 0, most: 20, standard: 1 });
  });

  it.each([
    [{ galaxy: 0, system: 1 }],
    [{ galaxy: 4, system: 1 }],
    [{ galaxy: 1, system: 0 }],
    [{ galaxy: 1, system: 11 }],
    [{ galaxy: 1.5, system: 1 }],
    [{ galaxy: '1', system: 1 }],
    [{ galaxy: 1, system: null }],
  ])('refuses a system outside the universe: %j', (pick) => {
    expect(startError({ ...base, ...pick })).toBe('range');
  });

  it('refuses the same system at distance 1 and allows the next one', () => {
    expect(startError({ ...base, galaxy: 1, system: 5 })).toBe('close');
    expect(startError({ ...base, galaxy: 1, system: 6 })).toBeNull();
    expect(startError({ ...base, galaxy: 1, system: 4 })).toBeNull();
  });

  it('counts the distance in systems and refuses everything closer', () => {
    const wide = { ...base, distance: 3 };
    expect(startError({ ...wide, galaxy: 1, system: 7 })).toBe('close');
    expect(startError({ ...wide, galaxy: 1, system: 3 })).toBe('close');
    expect(startError({ ...wide, galaxy: 1, system: 8 })).toBeNull();
    expect(startError({ ...wide, galaxy: 1, system: 2 })).toBeNull();
  });

  it('never counts another galaxy', () => {
    expect(startError({ ...base, galaxy: 2, system: 5 })).toBeNull();
  });

  it('allows the same system with the distance 0', () => {
    expect(
      startError({ ...base, distance: 0, galaxy: 1, system: 5 }),
    ).toBeNull();
  });

  it('refuses a system without a free position, after the distance', () => {
    expect(
      startError({ ...base, galaxy: 2, system: 1, freePositions: 0 }),
    ).toBe('full');
    expect(
      startError({ ...base, galaxy: 1, system: 5, freePositions: 0 }),
    ).toBe('close');
  });

  it('lets a player without a planet only choose and set options', () => {
    expect([...START_CHOICE_ACTIONS].sort()).toEqual([
      'chooseStart',
      'options',
    ]);
    expect(startChoiceRefuses('chooseStart')).toBe(false);
    expect(startChoiceRefuses('options')).toBe(false);
    expect(startChoiceRefuses('build')).toBe(true);
    expect(startChoiceRefuses('send')).toBe(true);
  });
});
