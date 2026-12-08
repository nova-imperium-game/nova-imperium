import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ALLOWED,
  readDeclared,
  readLive,
  releasedIn,
  slugOf,
} from './allowed.ts';

const folderWith = (files: Record<string, unknown>): string => {
  const folder = mkdtempSync(path.join(tmpdir(), 'allowed-test-'));
  mkdirSync(folder, { recursive: true });
  for (const [name, content] of Object.entries(files))
    writeFileSync(path.join(folder, name), JSON.stringify(content));
  return folder;
};

const good = {
  path: '*.cfg.roundGuilds',
  kind: 'added' as const,
  reason: 'a reason',
  source: ['commit abc1234'],
};

describe('the declared differences of the upgrade (#653, layer 2)', () => {
  it('name each file after its entry', () => {
    expect(slugOf(good)).toBe('added-cfg-roundguilds');
    expect(
      slugOf({ path: '*.achievements.daily.reward[*]', kind: 'changed' }),
    ).toBe('changed-achievements-daily-reward-each');
  });

  it('are read from the folder, each with a reason and a source', () => {
    for (const entry of ALLOWED) {
      expect(entry.reason.trim()).not.toBe('');
      expect(entry.source.length).toBeGreaterThan(0);
    }
    const pairs = ALLOWED.map((entry) => `${entry.kind} ${entry.path}`);
    expect(new Set(pairs).size).toBe(pairs.length);
  });

  it('may be none: an entry the release tag holds unchanged is released already, so no release empties the folder', () => {
    expect(readDeclared(folderWith({}))).toEqual([]);
    expect(readDeclared(folderWith({ '.gitkeep': '' }))).toEqual([]);
  });

  it('read a good file and refuse a file with another name, another field or a missing source', () => {
    expect(
      readDeclared(folderWith({ 'added-cfg-roundguilds.json': good })),
    ).toEqual([good]);
    expect(() => readDeclared(folderWith({ 'other.json': good }))).toThrow(
      /the file of this entry/,
    );
    expect(() =>
      readDeclared(
        folderWith({
          'added-cfg-roundguilds.json': { ...good, extra: 1 },
        }),
      ),
    ).toThrow(/the fields are/);
    expect(() =>
      readDeclared(
        folderWith({
          'added-cfg-roundguilds.json': { ...good, source: [] },
        }),
      ),
    ).toThrow(/source is a list/);
    expect(() =>
      readDeclared(
        folderWith({
          'added-cfg-roundguilds.json': { ...good, kind: 'moved' },
        }),
      ),
    ).toThrow(/kind is one of/);
  });

  it('leave out an entry that the release tag holds unchanged, so no release has to empty the folder (#792)', () => {
    const repo = mkdtempSync(path.join(tmpdir(), 'allowed-repo-'));
    const gitIn = (...args: string[]) =>
      execFileSync('git', args, {
        ...Object.fromEntries([['cwd', repo]]),
        encoding: 'utf8',
        ...Object.fromEntries([
          [
            'env',
            {
              PATH: process.env.PATH,
              GIT_CONFIG_GLOBAL: '/dev/null',
              GIT_AUTHOR_NAME: 'Test',
              GIT_AUTHOR_EMAIL: 'test@example.org',
              GIT_COMMITTER_NAME: 'Test',
              GIT_COMMITTER_EMAIL: 'test@example.org',
            },
          ],
        ]),
      });
    const folder = path.join(repo, 'allowed');
    mkdirSync(folder);
    const early = { ...good, reason: 'declared before the release' };
    writeFileSync(
      path.join(folder, 'added-cfg-roundguilds.json'),
      JSON.stringify(early),
    );
    gitIn('init', '-q', '-b', 'main');
    gitIn('add', '-A');
    gitIn('commit', '-q', '-m', 'release');
    gitIn('tag', '1.0.0');
    const released = releasedIn(repo, '1.0.0', 'allowed');
    expect(released('added-cfg-roundguilds.json')).toBe(JSON.stringify(early));
    expect(released('added-other.json')).toBeNull();
    // Held unchanged by the tag: released already, not live.
    expect(readLive(folder, released)).toEqual([]);
    // Changed after the tag: live again.
    const fresh = { ...good, reason: 'declared after the release' };
    writeFileSync(
      path.join(folder, 'added-cfg-roundguilds.json'),
      JSON.stringify(fresh),
    );
    expect(readLive(folder, released)).toEqual([fresh]);
    // A new file: live.
    const other = { ...good, path: '*.cfg.other' };
    writeFileSync(
      path.join(folder, 'added-cfg-other.json'),
      JSON.stringify(other),
    );
    expect(readLive(folder, released)).toEqual([other, fresh]);
    // A tag that does not exist holds nothing: every entry is live.
    expect(readLive(folder, releasedIn(repo, '9.9.9', 'allowed'))).toEqual([
      other,
      fresh,
    ]);
  });
});
