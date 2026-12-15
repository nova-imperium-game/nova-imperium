// The order of the test files within a mutation run (not the order of the
// shards, which is reports/mutation-order.json), the `sequence.sequencer` of
// vitest.stryker.config.ts. Stryker stops a mutant's run at its first failing
// test (bail 1), so the order decides how long a killed mutant takes, never
// whether it is killed: every test file of the run still runs for a mutant
// that survives. Vitest's own order runs the longest and largest files first,
// which made a killed static mutant pay for every slow file before its killer
// (colony/entry.ts: about 950 tests and 113 s for each killed static mutant).
// This order runs first the test files that killed a static mutant of the
// same mutated file in the last report (most kills first), then every other
// file from the smallest to the largest. Measured on auth.ts and
// colony/entry.ts (2026-12-14): static mutant time 1556 s → 230 s, no mutant
// changed its status.
//
// The last report is the incremental file of the shard
// (MUTATION_TEST_ORDER_REPORT, an absolute path, set by mutation.yml and
// ci.yml); without it the order is by size only. The related file of a run
// (Stryker's `related`, its mutated file) names which hints apply.
import { readFileSync, statSync } from 'node:fs';
import { relative } from 'node:path';
import { BaseSequencer, type TestSpecification } from 'vitest/node';
import type { Mutant, Report } from './mutation-shards.ts';

/** The test files of a report that killed static mutants, per mutated file. */
export type Hints = Record<string, string[]>;

/** The report in the part this order reads; test ids map to their files. */
type OrderReport = Pick<Report, 'files'> & {
  testFiles?: Record<string, { tests: { id: string }[] }>;
};

const isRecord = (value: unknown): value is object =>
  typeof value === 'object' && value !== null;

/** Whether <value> has the parts of a report this order reads. */
function isOrderReport(value: unknown): value is OrderReport {
  if (!isRecord(value) || !('files' in value) || !isRecord(value.files))
    return false;
  return !('testFiles' in value) || isRecord(value.testFiles);
}

/** The ids of the tests that killed <mutant>, when it is a killed static one. */
function staticKillers(mutant: Mutant): unknown[] {
  if (mutant.static !== true || mutant.status !== 'Killed') return [];
  return Array.isArray(mutant.killedBy) ? mutant.killedBy : [];
}

/** The test files by their kills, most first (ties in path order). */
function byKills(kills: Map<string, number>): string[] {
  const count = (file: string) => kills.get(file) ?? 0;
  return [...kills.keys()].sort(
    (left, right) => count(right) - count(left) || left.localeCompare(right),
  );
}

/** The kills of the static mutants per test file. */
function killsOf(
  mutants: readonly Mutant[],
  fileOf: ReadonlyMap<string, string>,
): Map<string, number> {
  const kills = new Map<string, number>();
  for (const testId of mutants.flatMap(staticKillers)) {
    const test = typeof testId === 'string' ? fileOf.get(testId) : undefined;
    if (test) kills.set(test, (kills.get(test) ?? 0) + 1);
  }
  return kills;
}

/** The test file of each test id of the report. */
function testFilesOf(report: OrderReport): Map<string, string> {
  const fileOf = new Map<string, string>();
  for (const [file, tests] of Object.entries(report.testFiles ?? {}))
    for (const test of tests.tests) fileOf.set(test.id, file);
  return fileOf;
}

/**
 * Per mutated file, the test files that killed its static mutants, the file
 * with the most kills first (ties in path order, so the hints are stable).
 */
export function killers(report: OrderReport): Hints {
  const fileOf = testFilesOf(report);
  const hints: Hints = {};
  for (const [file, mutated] of Object.entries(report.files)) {
    const kills = killsOf(mutated.mutants, fileOf);
    if (kills.size) hints[file] = byKills(kills);
  }
  return hints;
}

/**
 * The order of the test files (paths relative to the root): the hints of the
 * related files first, in their order, then the rest from the smallest file to
 * the largest (ties in path order).
 */
export function ordered(
  files: readonly string[],
  related: readonly string[],
  hints: Hints,
  size: (file: string) => number,
): string[] {
  const first = [...new Set(related.flatMap((file) => hints[file] ?? []))];
  const rank = (file: string) => {
    const index = first.indexOf(file);
    return index < 0 ? first.length : index;
  };
  return [...files].sort(
    (left, right) =>
      rank(left) - rank(right) ||
      size(left) - size(right) ||
      left.localeCompare(right),
  );
}

/** The hints of the report at <path>; none when it is missing or unreadable. */
export function hintsOf(path: string | undefined): Hints {
  if (!path) return {};
  try {
    const report: unknown = JSON.parse(readFileSync(path, 'utf8'));
    return isOrderReport(report) ? killers(report) : {};
  } catch {
    return {};
  }
}

/** The size of a file in bytes; 0 when it cannot be read. */
function sizeOf(file: string): number {
  try {
    return statSync(file).size;
  } catch {
    return 0;
  }
}

/** Vitest's sequencer with the order above. */
export default class MutationTestOrder extends BaseSequencer {
  readonly #hints = hintsOf(process.env.MUTATION_TEST_ORDER_REPORT);
  readonly #sizes = new Map<string, number>();

  #size(file: string): number {
    const known = this.#sizes.get(file);
    if (known !== undefined) return known;
    const size = sizeOf(file);
    this.#sizes.set(file, size);
    return size;
  }

  override async sort(
    specs: TestSpecification[],
  ): Promise<TestSpecification[]> {
    const root = this.ctx.config.root;
    const fromRoot = (file: string) =>
      relative(root, file).split('\\').join('/');
    const byFile = new Map<string, TestSpecification[]>();
    const sizes = new Map<string, number>();
    for (const spec of specs) {
      const file = fromRoot(spec.moduleId);
      byFile.set(file, [...(byFile.get(file) ?? []), spec]);
      sizes.set(file, this.#size(spec.moduleId));
    }
    return ordered(
      [...byFile.keys()],
      (this.ctx.config.related ?? []).map(fromRoot),
      this.#hints,
      (file) => sizes.get(file) ?? 0,
    ).flatMap((file) => byFile.get(file) ?? []);
  }
}
