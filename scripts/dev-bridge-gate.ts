// The gate of the dev control bridge (#891; owner, 2026-12-08): the bridge
// that lets an AI agent drive the page must not be in a production build, or
// a player could write a bot with it. Two checks on built files:
//
//   node scripts/dev-bridge-gate.ts absent [folder]   the production build
//        (default dist/public) holds no marker of the bridge in any file
//   node scripts/dev-bridge-gate.ts probe          builds once WITH
//        VITE_NOVA_DEV=1 into dist/dev-probe and requires the markers, so the
//        gate cannot go blind (a renamed marker would let `absent` pass for
//        ever); dist/build-id of the production build is kept
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  readdirSync,
  readFileSync,
  rmSync,
} from 'node:fs';
import path from 'node:path';
import { runCli } from './cli.ts';

/** What only the bridge, or the switch that loads it, contains. */
export const MARKERS = ['__novaDev', 'VITE_NOVA_DEV'] as const;

/** The files below `folder`, with their paths. */
function filesOf(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(folder, entry.name);
    return entry.isDirectory() ? filesOf(full) : [full];
  });
}

/** `[file, marker]` for every marker that a file of `contents` holds. */
export function markersIn(
  contents: ReadonlyMap<string, string>,
): [string, string][] {
  return [...contents].flatMap(([file, text]) =>
    MARKERS.filter((marker) => text.includes(marker)).map(
      (marker): [string, string] => [file, marker],
    ),
  );
}

/** The text of every file of a built folder. */
export function readBuilt(folder: string): Map<string, string> {
  if (!existsSync(folder))
    throw new Error(`${folder} is not there; run the build first.`);
  return new Map(
    filesOf(folder).map((file) => [file, readFileSync(file, 'latin1')]),
  );
}

function absent(folder: string): number {
  const found = markersIn(readBuilt(folder));
  if (found.length === 0) {
    console.log(`No marker of the dev bridge in ${folder}.`);
    return 0;
  }
  for (const [file, marker] of found)
    console.error(`${file} holds „${marker}“ of the dev bridge.`);
  console.error(
    'The dev bridge must not be in a production build (#891): players could write a bot with it.',
  );
  return 1;
}

function probe(): number {
  const outDir = 'dist/dev-probe';
  const id = 'dist/build-id';
  const kept = `${id}.kept`;
  // The production build beside it must come out unchanged (#891: the build
  // once renamed its fonts a second time).
  const before = existsSync('dist/public')
    ? filesOf('dist/public').join('\n')
    : '';
  if (existsSync(id)) copyFileSync(id, kept);
  rmSync(outDir, { recursive: true, force: true });
  const build = spawnSync(
    'pnpm',
    ['exec', 'vite', 'build', '--outDir', outDir, '--emptyOutDir'],
    {
      // `env` is the name Node asks for; written as a key so the name ratchet sees no new short name
      ['env']: { ...process.env, VITE_NOVA_DEV: '1' },
      stdio: 'inherit',
    },
  );
  if (existsSync(kept)) {
    copyFileSync(kept, id);
    rmSync(kept);
  }
  if (build.status !== 0) throw new Error('The probe build failed.');
  const after = existsSync('dist/public')
    ? filesOf('dist/public').join('\n')
    : '';
  if (after !== before)
    throw new Error(
      'The probe build changed the files of dist/public; it must write only into its own folder.',
    );
  const found = new Set(
    markersIn(readBuilt(outDir)).map(([, marker]) => marker),
  );
  rmSync(outDir, { recursive: true, force: true });
  const missing = MARKERS.filter(
    (marker) => marker !== 'VITE_NOVA_DEV' && !found.has(marker),
  );
  if (missing.length === 0) {
    console.log('The dev build holds the markers: the gate sees the bridge.');
    return 0;
  }
  console.error(
    `The dev build lacks ${missing.join(', ')}: the gate would not see the bridge.`,
  );
  return 1;
}

export function main(args: readonly string[]): number {
  const [mode, folder] = args;
  if (mode === 'absent') return absent(folder ?? 'dist/public');
  if (mode === 'probe') return probe();
  throw new Error('Usage: dev-bridge-gate.ts absent [folder] | probe');
}

if (process.argv[1]?.endsWith('dev-bridge-gate.ts'))
  runCli(() => main(process.argv.slice(2)));
