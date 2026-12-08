// Who gets the cargo after the battle of an interception (#444).
import { describe, expect, it } from 'vitest';
import { booty } from './intercept-booty.ts';

describe('booty', () => {
  const cargo = { m: 100, c: 60, d: 40 };

  it('gives the winning interceptors the cargo up to their free holds, split by space', () => {
    const result = booty(cargo, 'att', [50, 50], 0);
    expect(result.kept).toEqual({ m: 0, c: 0, d: 0 });
    const taken = result.shares.reduce(
      (whole, share) => whole + share.m + share.c + share.d,
      0,
    );
    expect(taken).toBe(100);
  });

  it('takes the whole cargo when the holds carry it all', () => {
    expect(booty(cargo, 'att', [1000], 0).shares[0]).toEqual(cargo);
  });

  it('leaves the cargo to the transport, cut to its surviving hold, when it is not beaten', () => {
    for (const winner of ['def', 'draw'] as const) {
      const result = booty(cargo, winner, [50], 80);
      expect(result.shares[0]).toEqual({ m: 0, c: 0, d: 0 });
      const kept = result.kept.m + result.kept.c + result.kept.d;
      expect(kept).toBe(80);
    }
  });
});
