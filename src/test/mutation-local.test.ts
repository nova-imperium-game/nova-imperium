// The local mutation check of a branch (#899): the same files as the
// partial plan, the same test set and configuration as the complete run,
// and the same floor comparison as its gate.
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  failures,
  parseStandard,
  STANDARD,
} from '../../scripts/mutation-gate.ts';
import { FLOORS_FILE } from '../../scripts/mutation-floorfile.ts';
import {
  LOCAL_CONFIG,
  localFiles,
  main,
  real,
} from '../../scripts/mutation-local.ts';
import { partialConfig } from '../../scripts/mutation-partial.ts';
import {
  shardConfig,
  type StrykerConfig,
} from '../../scripts/mutation-shards.ts';

const STRYKER_TEXT = readFileSync('stryker.config.json', 'utf8');
const stryker = JSON.parse(STRYKER_TEXT) as StrykerConfig;

/** A git stub: the changed files for diff, a fixed merge base. */
const gitOf =
  (changed: readonly string[], shows: Record<string, string> = {}) =>
  (gitArgs: string[]): string => {
    if (gitArgs[0] === 'merge-base') return 'base\n';
    if (gitArgs[0] === 'diff')
      return changed.map((file) => `${file}\0`).join('');
    if (gitArgs[0] === 'show') {
      const text = shows[gitArgs[1]!];
      if (text === undefined) throw new Error('no such file');
      return text;
    }
    throw new Error(`unexpected git ${gitArgs.join(' ')}`);
  };

describe('the local check uses the test set of the complete run (#899)', () => {
  const files = ['src/server/http/request.ts'];

  it('runs Stryker with the configuration of a shard of the complete run, only without the incremental file', () => {
    const local = partialConfig(stryker, files);
    const complete = shardConfig(stryker, [files], 1);
    expect(local).toEqual({ ...complete, incremental: false });
  });

  it('runs every test of vitest.stryker.config.ts: no filter of the test files', () => {
    const local = partialConfig(stryker, files) as Record<string, unknown>;
    expect(local.vitest).toEqual(stryker.vitest);
    expect((local.vitest as Record<string, unknown>).configFile).toBe(
      'vitest.stryker.config.ts',
    );
    for (const name of ['testFiles', 'testRunnerNodeArgs', 'commandRunner'])
      expect(local).not.toHaveProperty(name);
    expect(local.vitest).not.toHaveProperty('related');
    expect(local.vitest).not.toHaveProperty('dir');
  });

  it('checks each file against the same floor as the gate of the complete run', () => {
    const standard = parseStandard(
      readFileSync(STANDARD, 'utf8'),
      readFileSync(FLOORS_FILE, 'utf8'),
    );
    const file = Object.keys(standard.floors)[0]!;
    const report = {
      files: { [file]: { mutants: [{ status: 'Survived' }] } },
      config: { mutate: [file] },
    };
    const below = (lines: string[]) =>
      lines.filter((line) => line.includes('below the floor'));
    const partial = failures(report, standard, 80, [file]);
    const complete = failures(report, standard, 80);
    expect(below(partial)).toHaveLength(1);
    expect(below(partial)).toEqual(below(complete));
  });
});

describe('localFiles', () => {
  const mutate = ['src/**/*.ts', '!**/*.test.ts'];
  const exists = (file: string) => !file.endsWith('.svelte.ts');

  it('takes the partial plan: changed sources and the sources of changed tests', () => {
    const changes = gitOf(['src/a.ts', 'src/b.test.ts', 'docs/x.md']);
    expect(localFiles('base', 'HEAD', mutate, changes, exists)).toEqual({
      reasons: [],
      files: ['src/a.ts', 'src/b.ts'],
    });
  });

  it('still checks the changed files when the CI would run everything', () => {
    const changes = gitOf(['src/a.ts', 'stryker.config.json']);
    const found = localFiles('base', 'HEAD', mutate, changes, exists);
    expect(found.reasons).toEqual([
      'stryker.config.json configures the mutation run',
    ]);
    expect(found.files).toEqual(['src/a.ts']);
  });
});

describe('main', () => {
  const read = (file: string): string => {
    if (file === 'stryker.config.json') return STRYKER_TEXT;
    throw new Error(`unexpected read ${file}`);
  };

  it('writes the configuration, runs Stryker without a test filter and then the partial gate', () => {
    const written: Record<string, string> = {};
    const runner = vi.fn(() => 0);
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const code = main([], {
      history: gitOf(['src/server/http/request.ts']),
      exists: () => true,
      read,
      write: (file, text) => {
        written[file] = text;
      },
      command: runner,
    });
    expect(code).toBe(0);
    expect(runner.mock.calls).toEqual([
      ['pnpm', ['test:mutation', LOCAL_CONFIG]],
      [
        'node',
        ['scripts/mutation-gate.ts', '--partial'],
        { MUTATION_FILES: '["src/server/http/request.ts"]' },
      ],
    ]);
    expect(JSON.parse(written[LOCAL_CONFIG]!)).toEqual(
      partialConfig(stryker, ['src/server/http/request.ts']),
    );
    vi.restoreAllMocks();
  });

  it('fails with Stryker and runs no gate then', () => {
    const runner = vi.fn(() => 2);
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(
      main(['origin/other'], {
        history: gitOf(['src/server/http/request.ts']),
        exists: () => true,
        read,
        write: () => {},
        command: runner,
      }),
    ).toBe(2);
    expect(runner).toHaveBeenCalledTimes(1);
    vi.restoreAllMocks();
  });

  it('gives the exit code of the gate', () => {
    const runner = vi.fn((command: string) => (command === 'node' ? 1 : 0));
    vi.spyOn(console, 'log').mockImplementation(() => {});
    expect(
      main([], {
        history: gitOf(['src/server/http/request.ts']),
        exists: () => true,
        read,
        write: () => {},
        command: runner,
      }),
    ).toBe(1);
    vi.restoreAllMocks();
  });

  it('checks nothing when no mutated file changed', () => {
    const runner = vi.fn(() => 0);
    const logged = vi.spyOn(console, 'log').mockImplementation(() => {});
    expect(
      main([], {
        history: gitOf(['docs/a.md']),
        exists: () => true,
        read,
        write: () => {},
        command: runner,
      }),
    ).toBe(0);
    expect(runner).not.toHaveBeenCalled();
    expect(logged).toHaveBeenCalledWith(
      'No mutated file changed since origin/main: nothing to check.',
    );
    vi.restoreAllMocks();
  });

  it('refuses more than one argument, which could be read as a test filter', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(main(['origin/main', 'src/server/http'])).toBe(1);
    vi.restoreAllMocks();
  });
});

describe('the real dependencies', () => {
  it('write a file in a new folder and read it back', () => {
    const folder = mkdtempSync(join(tmpdir(), 'mutation-local-'));
    const file = join(folder, 'a/b.txt');
    real.write(file, 'text');
    expect(real.read(file)).toBe('text');
    expect(real.exists(file)).toBe(true);
    rmSync(folder, { recursive: true, force: true });
  });

  it('run a command with the added environment and give its exit code', () => {
    expect(
      real.command('node', ['-e', 'process.exit(Number(process.env.CODE))'], {
        CODE: '3',
      }),
    ).toBe(3);
    expect(real.command('node', ['-e', ''])).toBe(0);
    delete process.env.CODE;
  });

  it('run git', () => {
    expect(real.history(['rev-parse', '--is-inside-work-tree']).trim()).toBe(
      'true',
    );
  });
});

describe('main names why the CI would run everything', () => {
  it('and still checks the changed files', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const runner = vi.fn(() => 0);
    expect(
      main([], {
        history: gitOf(['src/server/http/request.ts', 'tsconfig.json']),
        exists: () => true,
        read: (file) => (file === 'stryker.config.json' ? STRYKER_TEXT : ''),
        write: () => {},
        command: runner,
      }),
    ).toBe(0);
    expect(error).toHaveBeenCalledWith(
      'The CI would run everything (tsconfig.json configures the mutation run); here only the changed files.',
    );
    expect(runner).toHaveBeenCalledTimes(2);
    vi.restoreAllMocks();
  });
});
