// Which flights a scan marks „Transport“ (#444; owner, 2026-11-27, 266a, 267c).
import { describe, expect, it } from 'vitest';
import { INTERCEPTABLE, markError } from './marks.ts';

const flying = { mission: 'transport', state: 'out' } as const;
const levels = { scanner: 8, owner: 8, needed: 8 };

describe('the mark of a scan (267c, 266a)', () => {
  it('lists only the transport as interceptable', () => {
    expect(INTERCEPTABLE).toEqual(['transport']);
  });

  it('marks a transport on its way out when both levels hold', () => {
    expect(markError(flying, levels)).toBeNull();
    expect(markError(flying, { scanner: 12, owner: 3, needed: 8 })).toBeNull();
  });

  it('marks no other kind of flight', () => {
    for (const mission of ['attack', 'spy', 'hold', 'deploy'] as const)
      expect(markError({ mission, state: 'out' }, levels)).toBe('kind');
  });

  it('marks no flight that holds or flies back', () => {
    expect(markError({ ...flying, state: 'back' }, levels)).toBe('state');
    expect(markError({ ...flying, state: 'hold' }, levels)).toBe('state');
  });

  it('needs the level of the round: one below it marks nothing', () => {
    expect(markError(flying, { scanner: 7, owner: 1, needed: 8 })).toBe(
      'level',
    );
    expect(markError(flying, { scanner: 8, owner: 1, needed: 8 })).toBeNull();
  });

  it('needs at least the Auspex-Lehre of the flight owner: a better one is not marked', () => {
    expect(markError(flying, { scanner: 9, owner: 10, needed: 8 })).toBe(
      'weaker',
    );
    expect(markError(flying, { scanner: 10, owner: 10, needed: 8 })).toBeNull();
  });
});
