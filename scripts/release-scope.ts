// The scope of a release as a list in the release pull request (#530,
// owner, 2026-11-30, O24): the issues closed by the pull requests merged
// since the last tag, each with its labels, and a mark for every deviation.
// Called by scripts/release-pr.sh:
//
//   node scripts/release-scope.ts <pull request number>...
//        from the environment: GITHUB_REPOSITORY and GH_TOKEN (read access
//        to pull requests and issues). Prints the Markdown section; the
//        loop reads it before it tells the owner that the release is ready.
import { execFileSync } from 'node:child_process';

/** The marks of an issue in the list. */
export type Scope = 'in scope' | 'exception' | 'outside the scope';

/** What the classification needs of an issue. */
export interface ScopeIssue {
  number: number;
  title: string;
  labels: readonly string[];
  /** Whether the label `ready` was ever put on the issue (its events). */
  wasReady: boolean;
  /** The bodies of its comments. */
  comments: readonly string[];
}

/** The issues a pull request body closes (`Closes #1`, `Fixes #2`, `Resolved #3`), each once. */
export function closedBy(body: string): number[] {
  const found = [
    ...body.matchAll(
      /\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s+#(\d+)\b/gi,
    ),
  ].map((match) => Number(match[1]));
  return [...new Set(found)];
}

/** Whether a comment is an exception of the owner: it starts with „Ausnahme“. */
export const isException = (comment: string): boolean =>
  comment.trimStart().startsWith('Ausnahme');

/**
 * The mark of an issue [V]: an issue closed without ever having been
 * `ready` is outside the scope, unless a comment starting with „Ausnahme“
 * accepts it (owner, O24). An issue that was `ready` is in scope.
 */
export function scopeOf(issue: ScopeIssue): Scope {
  if (issue.comments.some(isException)) return 'exception';
  return issue.wasReady ? 'in scope' : 'outside the scope';
}

/** The Markdown section for the body of the release pull request. */
export function scopeSection(issues: readonly ScopeIssue[]): string {
  const lines = issues.map((issue) => {
    const labels = issue.labels.length ? ` [${issue.labels.join(', ')}]` : '';
    const mark = scopeOf(issue);
    const text =
      mark === 'in scope'
        ? ''
        : mark === 'exception'
          ? ' — Ausnahme des Owners (accepted)'
          : ' — **außerhalb des Umfangs**';
    return `- #${issue.number} ${issue.title}${labels}${text}`;
  });
  return [
    '## Issues of this release',
    '',
    ...(lines.length ? lines : ['- (no linked issues)']),
    '',
  ].join('\n');
}

/** Gets one JSON document from the REST API of GitHub. */
export type Reader = (path: string) => unknown;

const ghReader: Reader = (path) =>
  JSON.parse(
    execFileSync('gh', ['api', '--paginate', '--slurp', path], {
      encoding: 'utf8',
    }),
  );

/** Every item of a paginated, slurped answer. */
const flat = (answer: unknown): unknown[] =>
  (answer as unknown[]).flatMap((page) =>
    Array.isArray(page) ? page : [page],
  );

/** The issues the pull requests close, read from GitHub. */
export function readIssues(
  repo: string,
  pulls: readonly number[],
  fetchJson: Reader = ghReader,
): ScopeIssue[] {
  const numbers = new Set<number>();
  for (const pull of pulls) {
    const [body] = flat(fetchJson(`repos/${repo}/pulls/${pull}`)) as {
      body: string | null;
    }[];
    for (const issue of closedBy(body?.body ?? '')) numbers.add(issue);
  }
  return [...numbers]
    .sort((left, right) => left - right)
    .map((number) => {
      const [issue] = flat(fetchJson(`repos/${repo}/issues/${number}`)) as {
        title: string;
        labels: { name: string }[];
        pull_request?: unknown;
      }[];
      const events = flat(
        fetchJson(`repos/${repo}/issues/${number}/events`),
      ) as {
        event: string;
        label?: { name: string };
      }[];
      const comments = flat(
        fetchJson(`repos/${repo}/issues/${number}/comments`),
      ) as {
        body?: string;
      }[];
      return {
        number,
        title: issue?.title ?? '',
        labels: (issue?.labels ?? []).map((label) => label.name),
        wasReady: events.some(
          (event) => event.event === 'labeled' && event.label?.name === 'ready',
        ),
        comments: comments.map((comment) => comment.body ?? ''),
      };
    });
}

/** The command line: the section for the pull requests named. */
export function main(
  args: readonly string[],
  environment: Record<string, string | undefined>,
  fetchJson: Reader = ghReader,
): string {
  const repo = environment.GITHUB_REPOSITORY;
  if (!repo) throw new Error('GITHUB_REPOSITORY is not set');
  const pulls = args.map(Number).filter((number) => Number.isInteger(number));
  return scopeSection(readIssues(repo, pulls, fetchJson));
}

if (import.meta.main) {
  try {
    process.stdout.write(`${main(process.argv.slice(2), process.env)}\n`);
  } catch (error) {
    // The list is a help: a failed read must not stop the release.
    console.error(`::warning::The issue list was not built: ${String(error)}`);
    process.exit(0);
  }
}
