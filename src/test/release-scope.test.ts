// The list of the issues in the release pull request (#530, O24): in scope,
// outside the scope, and an accepted exception of the owner.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  closedBy,
  isException,
  main,
  readIssues,
  type Reader,
  type ScopeIssue,
  scopeOf,
  scopeSection,
} from '../../scripts/release-scope.ts';

const issue = (extra: Partial<ScopeIssue> = {}): ScopeIssue => ({
  number: 7,
  title: 'A feature',
  labels: ['enhancement'],
  wasReady: true,
  comments: [],
  ...extra,
});

describe('closedBy', () => {
  it('reads every closing keyword once and ignores other mentions', () => {
    expect(
      closedBy('Closes #3\nfixes #4, Resolved #5, closes #3, see #6'),
    ).toEqual([3, 4, 5]);
    expect(closedBy('no link')).toEqual([]);
  });
});

describe('scopeOf', () => {
  it('puts an issue that was ready in scope', () => {
    expect(scopeOf(issue())).toBe('in scope');
  });

  it('puts an issue that never was ready outside the scope', () => {
    expect(scopeOf(issue({ wasReady: false }))).toBe('outside the scope');
  });

  it('accepts an exception: a comment that starts with „Ausnahme“', () => {
    const accepted = issue({
      wasReady: false,
      comments: ['hm', '  Ausnahme: the owner wants it'],
    });
    expect(scopeOf(accepted)).toBe('exception');
    expect(isException('Ausnahme')).toBe(true);
    expect(isException('Keine Ausnahme')).toBe(false);
  });
});

describe('scopeSection', () => {
  it('lists each issue with its labels and marks the deviations', () => {
    const text = scopeSection([
      issue({ number: 1, title: 'In', labels: ['ready', 'domain:ui'] }),
      issue({ number: 2, title: 'Out', labels: [], wasReady: false }),
      issue({
        number: 3,
        title: 'Excepted',
        wasReady: false,
        comments: ['Ausnahme'],
      }),
    ]);
    expect(text).toBe(
      [
        '## Issues of this release',
        '',
        '- #1 In [ready, domain:ui]',
        '- #2 Out — **außerhalb des Umfangs**',
        '- #3 Excepted [enhancement] — Ausnahme des Owners (accepted)',
        '',
      ].join('\n'),
    );
  });

  it('says so when no issue is linked', () => {
    expect(scopeSection([])).toContain('- (no linked issues)');
  });
});

describe('readIssues and main', () => {
  const answers: Record<string, unknown> = {
    'repos/o/r/pulls/10': [{ body: 'Closes #1' }],
    'repos/o/r/pulls/11': [{ body: 'Closes #2, closes #1' }],
    'repos/o/r/issues/1': [{ title: 'One', labels: [{ name: 'ready' }] }],
    'repos/o/r/issues/1/events': [
      [{ event: 'labeled', label: { name: 'ready' } }],
    ],
    'repos/o/r/issues/1/comments': [[]],
    'repos/o/r/issues/2': [{ title: 'Two', labels: [{ name: 'bug' }] }],
    'repos/o/r/issues/2/events': [[{ event: 'closed' }]],
    'repos/o/r/issues/2/comments': [[{ body: 'Ausnahme: ok' }]],
  };
  const reader: Reader = (path) => {
    const answer = answers[path];
    if (!answer) throw new Error(`unexpected ${path}`);
    return answer;
  };
  const flatAnswer: Reader = (path) => {
    const answer = reader(path) as unknown[];
    return path.endsWith('/events') || path.endsWith('/comments')
      ? answer
      : [answer[0]];
  };

  it('reads each closed issue once, with its events and comments', () => {
    const issues = readIssues('o/r', [10, 11], flatAnswer);
    expect(issues.map((item) => [item.number, item.wasReady])).toEqual([
      [1, true],
      [2, false],
    ]);
    expect(scopeOf(issues[1]!)).toBe('exception');
  });

  it('builds the section for the pull requests of the command line', () => {
    const text = main(
      ['10', '11', 'x'],
      { GITHUB_REPOSITORY: 'o/r' },
      flatAnswer,
    );
    expect(text).toContain('- #1 One [ready]');
    expect(text).toContain('- #2 Two [bug] — Ausnahme des Owners (accepted)');
  });

  it('refuses to run without a repository', () => {
    expect(() => main(['1'], {}, flatAnswer)).toThrow('GITHUB_REPOSITORY');
  });
});

describe('release-pr.sh', () => {
  const script = readFileSync('scripts/release-pr.sh', 'utf8');

  it('puts the list between the pull requests and the checklist, and never stops on it', () => {
    expect(script).toContain('node scripts/release-scope.ts');
    expect(script).toMatch(/release-scope\.ts[^\n]*\|\| true\)/);
    expect(script.indexOf('Pull requests since')).toBeLessThan(
      script.indexOf('"$scope"'),
    );
    expect(script.indexOf('"$scope"')).toBeLessThan(
      script.indexOf('## Before the merge'),
    );
  });
});
