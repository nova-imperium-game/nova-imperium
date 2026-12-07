// The gate of the energy measurement (#488, D4 and D7; owner, 2026-11-28):
// e2e/energy.spec.ts measures what the page does in a window of a minute on a
// phone with the CPU throttled 4×. The counts (requests, layouts, style
// recalculations, DOM changes) are held without a margin, the times
// (TaskDuration, ScriptDuration) with +50 % on the median of 3 runs. The
// limits are in e2e/energy-limits.json, a ratchet like the mutation floors:
// anyone may lower a limit, raising one needs the owner, and the file is
// written only from a run on `main`. A limit that is not set yet does not
// fail; the run reports the measured value so that it can be set.

/** What one run measures in one scenario. */
export interface EnergySample {
  requests: number;
  layouts: number;
  styleRecalcs: number;
  domChanges: number;
  /** Milliseconds of the CDP metric TaskDuration. */
  taskMs: number;
  /** Milliseconds of the CDP metric ScriptDuration. */
  scriptMs: number;
}

export type EnergyMetric = keyof EnergySample;
export type EnergyLimits = Record<string, Partial<EnergySample>>;

/** Held without a margin. */
export const COUNTS: readonly EnergyMetric[] = [
  'requests',
  'layouts',
  'styleRecalcs',
  'domChanges',
];
/** Held with a margin. */
export const TIMES: readonly EnergyMetric[] = ['taskMs', 'scriptMs'];
/** The margin of the times above their limit (D4). */
export const TIME_MARGIN = 0.5;
/** The runs of each scenario; the median counts (D4). */
export const RUNS = 3;

/** The median of a list of numbers (the middle one, the mean of two for an even count). */
export function median(values: readonly number[]): number {
  if (!values.length) throw new Error('median of nothing');
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]!
    : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

/** The median of every metric over the runs of one scenario. */
export function medianSample(runs: readonly EnergySample[]): EnergySample {
  const pick = (metric: EnergyMetric): number =>
    median(runs.map((sample) => sample[metric]));
  return {
    requests: pick('requests'),
    layouts: pick('layouts'),
    styleRecalcs: pick('styleRecalcs'),
    domChanges: pick('domChanges'),
    taskMs: pick('taskMs'),
    scriptMs: pick('scriptMs'),
  };
}

/** What the gate found: the metrics above their limit, and those without one. */
export interface EnergyVerdict {
  failures: string[];
  unset: string[];
}

/** What a metric may reach: its limit, with the margin for a time. */
const allowed = (metric: EnergyMetric, limit: number): number =>
  TIMES.includes(metric) ? limit * (1 + TIME_MARGIN) : limit;

/** Compares the median of every scenario with its limits. */
export function checkEnergy(
  measured: Record<string, EnergySample>,
  limits: EnergyLimits,
): EnergyVerdict {
  const verdict: EnergyVerdict = { failures: [], unset: [] };
  const pairs = Object.entries(measured).flatMap(([scenario, sample]) =>
    [...COUNTS, ...TIMES].map((metric) => ({
      name: `${scenario} ${metric}`,
      value: sample[metric],
      limit: limits[scenario]?.[metric],
      metric,
    })),
  );
  for (const { name, value, limit, metric } of pairs) {
    if (limit === undefined) verdict.unset.push(`${name}: ${value}`);
    else if (value > allowed(metric, limit))
      verdict.failures.push(
        `${name}: ${value} is above ${allowed(metric, limit)} (limit ${limit})`,
      );
  }
  return verdict;
}
