// A new mutated file carries its own mutation score (owner, 2026-12-07,
// #845). A pull request runs no mutation job (#627), so a new file under the
// `mutate` globs reached `main` below its minimum (80 %, 90 % for a security
// file) and blocked the release (26.12.2). Now the pull request that adds
// such a file adds `mutation-scores/<path with "/" as "__">.txt` too: one
// line, the score of a local Stryker run on that file. The check refuses a
// new file without it, or with a score below the minimum of the file. The
// score is a claim, not a floor: a floor comes only from the report of a
// complete CI run (scripts/mutation-floors.ts), and the nightly run still
// decides. Once the floor of the file is in mutation-floors.txt, its score
// file is of no use any more.
//
//   node scripts/new-file-score.ts [<base>]   checks against the base
//        (the CI passes HEAD^1; locally the merge base with origin/main)
//   node scripts/new-file-score.ts --write [<report.json>]   writes the
//        score file of every file of the Stryker report (default
//        reports/mutation/mutation.json) that has no floor
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { runCli } from './cli.ts';
import { FLOORS_FILE } from './mutation-floorfile.ts';
import {
  parseStandard,
  type Standard,
  scoresOf,
  STANDARD,
} from './mutation-gate.ts';
import { mutatedFiles, type StrykerConfig } from './mutation-shards.ts';
import { baseOf, git } from './size-ratchet.ts';

/** The folder of the score files. */
export const FOLDER = 'mutation-scores';

/** The score file of the source file <file>. */
export const scoreFileOf = (file: string): string =>
  `${FOLDER}/${file.split('/').join('__')}.txt`;

/** The source file a score file belongs to. */
export const sourceOf = (scoreFile: string): string =>
  path.basename(scoreFile, '.txt').split('__').join('/');

/** The least score a new file needs: 90 % for a security file, else 80 %. */
export const minimumOf = (file: string, standard: Standard): number =>
  standard.security.includes(file) ? standard.securityTarget : standard.newFile;

/** The score a score file holds, or undefined when it is not one number. */
export function scoreOf(text: string): number | undefined {
  const match = /^(\d{1,3}(?:\.\d{1,2})?)\s*$/.exec(text);
  const value = match ? Number(match[1]) : undefined;
  return value !== undefined && value <= 100 ? value : undefined;
}

export interface Input {
  /** The files this change adds (a move is no addition). */
  added: readonly string[];
  /** Every file Stryker mutates. */
  mutated: readonly string[];
  standard: Standard;
  /** Score file name to its text. */
  scores: Readonly<Record<string, string>>;
}

/** The messages for one new mutated file: none when its score file is good. */
function checkNew(file: string, text: string | undefined, standard: Standard) {
  const name = scoreFileOf(file);
  const minimum = minimumOf(file, standard);
  if (text === undefined)
    return [
      `${file} is new and mutated, and has no ${name}: run Stryker on it (pnpm exec stryker run --mutate ${file}), kill the surviving mutants until it has at least ${minimum} %, then write the score file with: node scripts/new-file-score.ts --write (#845).`,
    ];
  const value = scoreOf(text);
  if (value === undefined)
    return [`${name}: not one score, a number from 0 to 100.`];
  if (value < minimum)
    return [
      `${name}: ${value} % is below ${minimum} %, the minimum of a new ${minimum === 80 ? '' : 'security '}file; kill more mutants of ${file}.`,
    ];
  return [];
}

/** One message per new mutated file without a good score, and per bad score file. */
export function problems(input: Input): string[] {
  const mutated = new Set(input.mutated);
  const lines = input.added
    .filter(
      (file) => mutated.has(file) && input.standard.floors[file] === undefined,
    )
    .flatMap((file) =>
      checkNew(
        file,
        input.scores[scoreFileOf(file).slice(FOLDER.length + 1)],
        input.standard,
      ),
    );
  for (const name of Object.keys(input.scores)) {
    const file = sourceOf(name);
    if (!mutated.has(file))
      lines.push(
        `${FOLDER}/${name} belongs to ${file}, which Stryker does not mutate (any more): remove it.`,
      );
  }
  return lines;
}

/** The text of every score file of the checkout at <root>, by file name. */
export function scoreTexts(root: string): Record<string, string> {
  const folder = path.join(root, FOLDER);
  if (!existsSync(folder)) return {};
  const lines: Record<string, string> = {};
  for (const name of readdirSync(folder).sort())
    if (name.endsWith('.txt'))
      lines[name] = readFileSync(path.join(folder, name), 'utf8');
  return lines;
}

/** The files added since <base>; a rename is not an addition. */
export function addedSince(root: string, base: string): string[] {
  const diff = git(root, ['diff', '-M', '--name-status', base]);
  if (diff.status) throw new Error(`git diff against ${base} failed`);
  return diff.out
    .split('\n')
    .map((line) => line.split('\t'))
    .filter(([status, file]) => status === 'A' && file)
    .map(([, file]) => file!);
}

/** The score files <report> asks for: every mutated file without a floor. */
export function toWrite(
  scores: Readonly<Record<string, number>>,
  standard: Standard,
): Record<string, string> {
  const lines: Record<string, string> = {};
  for (const [file, value] of Object.entries(scores))
    if (standard.floors[file] === undefined)
      lines[scoreFileOf(file)] = `${Math.floor(value * 100) / 100}\n`;
  return lines;
}

function standardAt(root: string): Standard {
  return parseStandard(
    readFileSync(path.join(root, STANDARD), 'utf8'),
    readFileSync(path.join(root, FLOORS_FILE), 'utf8'),
  );
}

function main(args: string[], root = process.cwd()): number {
  const standard = standardAt(root);
  if (args[0] === '--write') {
    const report = JSON.parse(
      readFileSync(
        path.join(root, args[1] ?? 'reports/mutation/mutation.json'),
        'utf8',
      ),
    ) as Parameters<typeof scoresOf>[0];
    mkdirSync(path.join(root, FOLDER), { recursive: true });
    for (const [name, text] of Object.entries(
      toWrite(scoresOf(report), standard),
    ))
      writeFileSync(path.join(root, name), text);
    return 0;
  }
  const base = baseOf(root, args[0], false);
  const config = JSON.parse(
    readFileSync(path.join(root, 'stryker.config.json'), 'utf8'),
  ) as StrykerConfig;
  const found = problems({
    added: base ? addedSince(root, base) : [],
    mutated: mutatedFiles(config.mutate),
    standard,
    scores: scoreTexts(root),
  });
  for (const line of found) console.error(line);
  if (!found.length)
    console.log('Every new mutated file has its mutation score (#845).');
  return found.length ? 1 : 0;
}

if (import.meta.main) runCli(() => main(process.argv.slice(2)));
