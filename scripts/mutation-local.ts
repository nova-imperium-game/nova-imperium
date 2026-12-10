// The local mutation check of a branch before its push (#899). Since #627 a
// pull request runs no mutation job, so this local run is the only check of
// a changed file before the complete run of the night or of the release pull
// request. In 26.12.3 a thread checked `request.ts` with Stryker and the
// http tests only (#887); such a score says nothing about the complete run,
// and each failed complete run costs about 2 h (#899). This
// command runs the same check the complete run does on the changed files:
//   - the files are those of the partial plan (scripts/mutation-partial.ts:
//     the changed mutated files and the mutated sources of changed tests);
//   - Stryker runs with the configuration of the complete run
//     (stryker.config.json, partialConfig: only "mutate" differs, no
//     incremental file), so with the same test set
//     (vitest.stryker.config.ts, every test but `stryker.excluded`); no test
//     filter can be passed;
//   - the gate is scripts/mutation-gate.ts --partial: each file against the
//     floor the complete run checks it against.
// It compares the commits from the merge base of <base> to HEAD: commit
// first. A change that would run everything in the CI (the mutation
// configuration, the test tool chain) still checks its changed files here.
//
//   node scripts/mutation-local.ts [<base>]     (pnpm test:mutation:changed)
//        <base> defaults to origin/main
import { spawnSync } from 'node:child_process';
import { runCli } from './cli.ts';
import { changedFiles } from './mutation-changes.ts';
import {
  type Deps as PartialDeps,
  partialConfig,
  partialSet,
  plan,
  real as partialReal,
} from './mutation-partial.ts';
import type { StrykerConfig } from './mutation-shards.ts';

const STRYKER = 'stryker.config.json';
export const LOCAL_CONFIG = 'reports/stryker-partial.config.json';

/** What the command reads, writes and runs; the defaults are the real ones. */
export type Deps = Pick<PartialDeps, 'exists' | 'read' | 'write'> & {
  /** Runs git and returns its output. */
  history: PartialDeps['git'];
  /** Runs a command with the variables added to its environment; its exit code. */
  command: (
    name: string,
    args: readonly string[],
    variables?: Record<string, string>,
  ) => number;
};

export const real: Deps = {
  exists: partialReal.exists,
  read: partialReal.read,
  write: partialReal.write,
  history: partialReal.git,
  // The child inherits the environment of this process, the variables added.
  command: (name, args, variables = {}) => {
    Object.assign(process.env, variables);
    return spawnSync(name, args, { stdio: 'inherit' }).status ?? 1;
  },
};

/**
 * The files to mutate for the commits from <from> to <to> (the arguments of
 * plan): the plan of the partial run, and the changed mutated files when the
 * plan would run everything (a local complete run takes hours; the CI or
 * the night runs it).
 */
export function localFiles(
  ...args: Parameters<typeof plan>
): ReturnType<typeof plan> {
  const found = plan(...args);
  if (!found.reasons.length) return found;
  const [from, until, mutate, history, exists] = args;
  return {
    reasons: found.reasons,
    files: partialSet(changedFiles(from, until, history), mutate, exists),
  };
}

/** Runs the check; see the head of the file. */
export function main(
  [base = 'origin/main', ...extra]: readonly string[] = process.argv.slice(2),
  deps: Partial<Deps> = {},
): number {
  if (extra.length) {
    console.error('Usage: mutation-local.ts [<base>]');
    return 1;
  }
  const used: Deps = Object.assign({}, real, deps);
  const from = used.history(['merge-base', base, 'HEAD']).trim();
  const config = JSON.parse(used.read(STRYKER)) as StrykerConfig;
  const found = localFiles(
    from,
    'HEAD',
    config.mutate,
    used.history,
    used.exists,
  );
  for (const reason of found.reasons)
    console.error(
      `The CI would run everything (${reason}); here only the changed files.`,
    );
  if (!found.files.length) {
    console.log(`No mutated file changed since ${base}: nothing to check.`);
    return 0;
  }
  console.log(
    `Mutating ${found.files.length} files:\n  ${found.files.join('\n  ')}`,
  );
  used.write(
    LOCAL_CONFIG,
    `${JSON.stringify(partialConfig(config, found.files), null, 2)}\n`,
  );
  const stryker = used.command('pnpm', ['test:mutation', LOCAL_CONFIG]);
  if (stryker !== 0) {
    console.error(`Stryker failed (exit ${stryker}).`);
    return stryker;
  }
  return used.command('node', ['scripts/mutation-gate.ts', '--partial'], {
    MUTATION_FILES: JSON.stringify(found.files),
  });
}

if (import.meta.main) runCli(() => main());
