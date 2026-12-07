// A new mutated file carries its own mutation score (#845).
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { parseStandard, type Standard } from '../../scripts/mutation-gate.ts';
import {
  addedSince,
  minimumOf,
  problems,
  scoreFileOf,
  scoreOf,
  scoreTexts,
  sourceOf,
  toWrite,
} from '../../scripts/new-file-score.ts';

const standard: Standard = parseStandard(
  '{"securityTarget":90,"newFile":80,"cap":95,"security":["src/server/auth.ts"],"exact":[]}',
  'src/core/old.ts 70\n',
);
const mutated = [
  'src/core/old.ts',
  'src/core/new.ts',
  'src/server/auth.ts',
  'src/features/a/b.ts',
];

describe('the score file of a source file', () => {
  it('names the folder, the path with "__" for "/", and ".txt"', () => {
    expect(scoreFileOf('src/features/a/b.ts')).toBe(
      'mutation-scores/src__features__a__b.ts.txt',
    );
    expect(sourceOf('src__features__a__b.ts.txt')).toBe('src/features/a/b.ts');
    expect(sourceOf(scoreFileOf('src/core/x.ts').split('/')[1]!)).toBe(
      'src/core/x.ts',
    );
  });

  it('reads one number from 0 to 100 with at most two decimals', () => {
    expect(scoreOf('93.44\n')).toBe(93.44);
    expect(scoreOf('80')).toBe(80);
    expect(scoreOf('100\n')).toBe(100);
    expect(scoreOf('0\n')).toBe(0);
    for (const wrong of [
      '',
      'x',
      '101',
      '93.456',
      '-1',
      '80 90',
      '80%',
      '\n80',
    ])
      expect(scoreOf(wrong), wrong).toBeUndefined();
  });

  it('asks 90 % of a security file and 80 % of any other new file', () => {
    expect(minimumOf('src/server/auth.ts', standard)).toBe(90);
    expect(minimumOf('src/core/new.ts', standard)).toBe(80);
  });
});

describe('the check of the new mutated files', () => {
  const check = (added: string[], scores: Record<string, string> = {}) =>
    problems({ added, mutated, standard, scores });

  it('refuses a new mutated file without a score file and says what to do', () => {
    const found = check(['src/core/new.ts']);
    expect(found).toHaveLength(1);
    expect(found[0]).toContain('src/core/new.ts is new and mutated');
    expect(found[0]).toContain('mutation-scores/src__core__new.ts.txt');
    expect(found[0]).toContain('--mutate src/core/new.ts');
    expect(found[0]).toContain('at least 80 %');
    expect(check(['src/server/auth.ts'])[0]).toContain('at least 90 %');
  });

  it('accepts a score at the minimum and above', () => {
    expect(
      check(['src/core/new.ts'], { 'src__core__new.ts.txt': '80\n' }),
    ).toEqual([]);
    expect(
      check(['src/server/auth.ts'], { 'src__server__auth.ts.txt': '90.01\n' }),
    ).toEqual([]);
  });

  it('refuses a score below the minimum, and one that is no number', () => {
    expect(
      check(['src/core/new.ts'], { 'src__core__new.ts.txt': '79.99\n' })[0],
    ).toContain('79.99 % is below 80 %, the minimum of a new file');
    expect(
      check(['src/server/auth.ts'], { 'src__server__auth.ts.txt': '89\n' })[0],
    ).toContain('the minimum of a new security file');
    expect(
      check(['src/core/new.ts'], { 'src__core__new.ts.txt': 'good\n' })[0],
    ).toContain('not one score');
  });

  it('leaves out added files that are not mutated or already have a floor', () => {
    expect(
      check(['src/core/other.ts', 'src/core/old.ts', 'README.md']),
    ).toEqual([]);
  });

  it('refuses the score file of a file Stryker does not mutate', () => {
    const found = check([], { 'src__core__gone.ts.txt': '90\n' });
    expect(found).toEqual([
      'mutation-scores/src__core__gone.ts.txt belongs to src/core/gone.ts, which Stryker does not mutate (any more): remove it.',
    ]);
    expect(check([], { 'src__core__new.ts.txt': '90\n' })).toEqual([]);
  });

  it('keeps the score file of a file that has its floor now', () => {
    expect(check([], { 'src__core__old.ts.txt': '75\n' })).toEqual([]);
  });
});

describe('writing the score files from a report', () => {
  it('writes the score rounded down, only for files without a floor', () => {
    expect(
      toWrite(
        { 'src/core/old.ts': 99, 'src/core/new.ts': 93.449, 'src/a.ts': 100 },
        standard,
      ),
    ).toEqual({
      'mutation-scores/src__core__new.ts.txt': '93.44\n',
      'mutation-scores/src__a.ts.txt': '100\n',
    });
  });
});

describe('the files of a checkout', () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const root of dirs.splice(0)) rmSync(root, { recursive: true });
  });
  const repo = (): string => {
    const root = mkdtempSync(path.join(tmpdir(), 'mutation-new-'));
    dirs.push(root);
    const gitIn = (...args: string[]) =>
      execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' });
    gitIn('init', '-q', '-b', 'main');
    gitIn('config', 'user.email', 'a@b.c');
    gitIn('config', 'user.name', 'a');
    return root;
  };

  it('reads the score files, ignoring other files', () => {
    const root = repo();
    expect(scoreTexts(root)).toEqual({});
    mkdirSync(path.join(root, 'mutation-scores'));
    writeFileSync(path.join(root, 'mutation-scores', 'a__b.ts.txt'), '91\n');
    writeFileSync(path.join(root, 'mutation-scores', 'README.md'), 'x');
    expect(scoreTexts(root)).toEqual({ 'a__b.ts.txt': '91\n' });
  });

  it('lists the added files, not the changed or the moved ones', () => {
    const root = repo();
    const gitIn = (...args: string[]) =>
      execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' });
    writeFileSync(
      path.join(root, 'kept.ts'),
      'export const alpha = 1;\n'.repeat(20),
    );
    writeFileSync(
      path.join(root, 'moved.ts'),
      'export const mover = 1;\n'.repeat(20),
    );
    gitIn('add', '.');
    gitIn('commit', '-q', '-m', 'base');
    const base = gitIn('rev-parse', 'HEAD').trim();
    writeFileSync(
      path.join(root, 'kept.ts'),
      'export const alpha = 2;\n'.repeat(20),
    );
    gitIn('mv', 'moved.ts', 'renamed.ts');
    writeFileSync(path.join(root, 'fresh.ts'), 'export const fresh = 1;\n');
    gitIn('add', '.');
    gitIn('commit', '-q', '-m', 'change');
    expect(addedSince(root, base)).toEqual(['fresh.ts']);
  });

  it('fails when the base is not a commit', () => {
    expect(() => addedSince(repo(), 'nonsense')).toThrow(
      'git diff against nonsense failed',
    );
  });
});
