// The gate of the energy measurement (#488, D4, D7): counts without a margin,
// times with +50 %, the median of 3 runs, an unset limit never fails.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { median } from '../../scripts/ci-timing.ts';
import {
  checkEnergy,
  type EnergySample,
  medianSample,
  RUNS,
  TIME_MARGIN,
} from '../../scripts/energy-gate.ts';

const sample = (over: Partial<EnergySample> = {}): EnergySample => ({
  requests: 15,
  layouts: 10,
  styleRecalcs: 20,
  domChanges: 5,
  taskMs: 100,
  scriptMs: 40,
  ...over,
});

describe('the median', () => {
  it('takes the middle run, whatever the order', () => {
    expect(median([5, 1, 3])).toBe(3);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBeNaN();
  });

  it('takes the median of every metric', () => {
    const result = medianSample([
      sample({ requests: 30, taskMs: 90 }),
      sample({ requests: 10, taskMs: 300 }),
      sample({ requests: 15, taskMs: 100 }),
    ]);
    expect(result.requests).toBe(15);
    expect(result.taskMs).toBe(100);
    expect(result.layouts).toBe(10);
    expect(result.styleRecalcs).toBe(20);
    expect(result.domChanges).toBe(5);
    expect(result.scriptMs).toBe(40);
    expect(RUNS).toBe(3);
  });
});

describe('checkEnergy', () => {
  const limits = { idle: sample() };

  it('passes a run at its limits', () => {
    expect(checkEnergy({ idle: sample() }, limits)).toEqual({
      failures: [],
      unset: [],
    });
  });

  it('fails a count that is one above its limit, without a margin', () => {
    for (const metric of [
      'requests',
      'layouts',
      'styleRecalcs',
      'domChanges',
    ] as const) {
      const verdict = checkEnergy(
        { idle: sample({ [metric]: sample()[metric] + 1 }) },
        limits,
      );
      expect(verdict.failures).toHaveLength(1);
      expect(verdict.failures[0]).toContain(`idle ${metric}`);
    }
  });

  it('lets a time grow by 50 % and fails above', () => {
    expect(TIME_MARGIN).toBe(0.5);
    expect(
      checkEnergy({ idle: sample({ taskMs: 150, scriptMs: 60 }) }, limits)
        .failures,
    ).toEqual([]);
    const verdict = checkEnergy(
      { idle: sample({ taskMs: 151, scriptMs: 61 }) },
      limits,
    );
    expect(verdict.failures).toHaveLength(2);
  });

  it('reports a metric without a limit and does not fail', () => {
    const verdict = checkEnergy({ idle: sample(), hidden: sample() }, limits);
    expect(verdict.failures).toEqual([]);
    expect(verdict.unset).toHaveLength(6);
    expect(verdict.unset[0]).toContain('hidden requests: 15');
  });
});

describe('the checked-in limits', () => {
  it('are a file of numbers by scenario', () => {
    const limits = JSON.parse(
      readFileSync('e2e/energy-limits.json', 'utf8'),
    ) as Record<string, Record<string, unknown>>;
    for (const scenario of Object.values(limits))
      for (const value of Object.values(scenario))
        expect(typeof value).toBe('number');
  });
});
