import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import type { TestSpecification, Vitest } from 'vitest/node';
import MutationTestOrder, {
  hintsOf,
  killers,
  ordered,
} from '../../scripts/mutation-test-order.ts';

const folder = mkdtempSync(join(tmpdir(), 'mutation-test-order-'));
afterAll(() => rmSync(folder, { recursive: true, force: true }));

const report = {
  files: {
    'src/a.ts': {
      mutants: [
        { static: true, status: 'Killed', killedBy: ['1'] },
        { static: true, status: 'Killed', killedBy: ['2', '3'] },
        { static: true, status: 'Killed', killedBy: ['3'] },
        // not static, not killed, or an unknown test: no hint
        { static: false, status: 'Killed', killedBy: ['4'] },
        { static: true, status: 'Survived', killedBy: ['4'] },
        { static: true, status: 'Killed', killedBy: ['99', 7] },
        { static: true, status: 'Killed' },
      ],
    },
    'src/b.ts': { mutants: [{ static: false, status: 'Killed' }] },
  },
  testFiles: {
    'src/x.test.ts': { tests: [{ id: '1' }, { id: '2' }] },
    'src/y.test.ts': { tests: [{ id: '3' }] },
    'src/z.test.ts': { tests: [{ id: '4' }] },
  },
};

describe('the killers of the static mutants of a file', () => {
  it('lists the test files by their kills, then by path', () => {
    expect(killers(report)).toEqual({
      'src/a.ts': ['src/x.test.ts', 'src/y.test.ts'],
    });
    const tied = {
      files: {
        'src/a.ts': {
          mutants: [
            { static: true, status: 'Killed', killedBy: ['2'] },
            { static: true, status: 'Killed', killedBy: ['1'] },
          ],
        },
      },
      testFiles: {
        'src/y.test.ts': { tests: [{ id: '2' }] },
        'src/x.test.ts': { tests: [{ id: '1' }] },
      },
    };
    expect(killers(tied)).toEqual({
      'src/a.ts': ['src/x.test.ts', 'src/y.test.ts'],
    });
  });

  it('has none without test files', () => {
    expect(killers({ files: report.files })).toEqual({});
  });
});

describe('the order of the test files', () => {
  const sizes: Record<string, number> = {
    'src/x.test.ts': 30,
    'src/y.test.ts': 10,
    'src/z.test.ts': 20,
    'src/w.test.ts': 20,
  };
  const size = (file: string) => sizes[file] ?? 0;
  const files = Object.keys(sizes);

  it('runs the smallest file first without a hint, ties by path', () => {
    expect(ordered(files, [], {}, size)).toEqual([
      'src/y.test.ts',
      'src/w.test.ts',
      'src/z.test.ts',
      'src/x.test.ts',
    ]);
  });

  it('runs the killers of the related file first, in their order', () => {
    const hints = { 'src/a.ts': ['src/x.test.ts', 'src/z.test.ts'] };
    expect(ordered(files, ['src/a.ts'], hints, size)).toEqual([
      'src/x.test.ts',
      'src/z.test.ts',
      'src/y.test.ts',
      'src/w.test.ts',
    ]);
    // the hints of another file do not apply
    expect(ordered(files, ['src/b.ts'], hints, size)[0]).toBe('src/y.test.ts');
  });

  it('keeps every file once and ignores a hint that is no file of the run', () => {
    const hints = {
      'src/a.ts': ['src/gone.test.ts', 'src/z.test.ts'],
      'src/b.ts': ['src/z.test.ts'],
    };
    const result = ordered(files, ['src/a.ts', 'src/b.ts'], hints, size);
    expect(result[0]).toBe('src/z.test.ts');
    expect([...result].sort()).toEqual([...files].sort());
  });
});

describe('the hints of a report file', () => {
  it('reads the killers of the report', () => {
    const path = join(folder, 'report.json');
    writeFileSync(path, JSON.stringify(report));
    expect(hintsOf(path)).toEqual(killers(report));
  });

  it('has none without a path, for a missing file or one that is no report', () => {
    expect(hintsOf(undefined)).toEqual({});
    expect(hintsOf(join(folder, 'missing.json'))).toEqual({});
    for (const [name, text] of [
      ['broken.json', '{'],
      ['null.json', 'null'],
      ['nofiles.json', '{"testFiles":{}}'],
      ['filesnull.json', '{"files":null}'],
      ['teststring.json', '{"files":{},"testFiles":"x"}'],
      ['mutants.json', '{"files":{"a":{}}}'],
    ]) {
      const path = join(folder, name!);
      writeFileSync(path, text!);
      expect(hintsOf(path), name).toEqual({});
    }
  });
});

describe('the sequencer of the mutation run', () => {
  const root = join(folder, 'root');
  const spec = (file: string) =>
    ({ moduleId: join(root, file) }) as unknown as TestSpecification;
  const sequencer = (related?: string[]) =>
    new MutationTestOrder({
      config: { root, related: related?.map((file) => join(root, file)) },
    } as unknown as Vitest);

  it('orders by the hints of the report named by the environment, then by size', async () => {
    const { mkdirSync } = await import('node:fs');
    mkdirSync(join(root, 'src'), { recursive: true });
    writeFileSync(join(root, 'src/x.test.ts'), 'x'.repeat(30));
    writeFileSync(join(root, 'src/y.test.ts'), 'y'.repeat(10));
    // the third file is not written: a missing file counts as size 0
    const path = join(folder, 'env-report.json');
    writeFileSync(path, JSON.stringify(report));
    const before = process.env.MUTATION_TEST_ORDER_REPORT;
    process.env.MUTATION_TEST_ORDER_REPORT = path;
    try {
      const specs = ['src/y.test.ts', 'src/x.test.ts', 'src/z.test.ts'].map(
        spec,
      );
      const twice = [...specs, spec('src/x.test.ts')];
      const names = (list: TestSpecification[]) =>
        list.map((item) => item.moduleId.slice(root.length + 1));
      expect(names(await sequencer(['src/a.ts']).sort(specs))).toEqual([
        'src/x.test.ts',
        'src/y.test.ts',
        'src/z.test.ts',
      ]);
      expect(names(await sequencer().sort(specs))).toEqual([
        'src/z.test.ts',
        'src/y.test.ts',
        'src/x.test.ts',
      ]);
      // a file with two specifications keeps both, next to each other
      expect(names(await sequencer().sort(twice))).toEqual([
        'src/z.test.ts',
        'src/y.test.ts',
        'src/x.test.ts',
        'src/x.test.ts',
      ]);
    } finally {
      if (before === undefined) delete process.env.MUTATION_TEST_ORDER_REPORT;
      else process.env.MUTATION_TEST_ORDER_REPORT = before;
    }
  });
});
