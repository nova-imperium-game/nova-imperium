// The dev control bridge stays out of production (#891): the scanner of the
// built files, and the source rules that keep the bridge behind the one
// build switch. The build itself is checked in the CI by
// `node scripts/dev-bridge-gate.ts absent` (production) and `probe` (a dev
// build must hold the markers, so the gate cannot go blind).
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import {
  main,
  MARKERS,
  markersIn,
  readBuilt,
} from '../../scripts/dev-bridge-gate.ts';

const made: string[] = [];
afterAll(() => {
  for (const folder of made) rmSync(folder, { recursive: true, force: true });
});

describe('the scanner of built files', () => {
  it('finds each marker in each file that holds it', () => {
    const found = markersIn(
      new Map([
        ['app.js', 'a __novaDev b'],
        ['chunk.js', 'clean'],
        ['x.js', 'VITE_NOVA_DEV and __novaDev'],
      ]),
    );
    expect(found).toEqual([
      ['app.js', '__novaDev'],
      ['x.js', '__novaDev'],
      ['x.js', 'VITE_NOVA_DEV'],
    ]);
  });

  it('finds nothing in a clean build', () => {
    expect(markersIn(new Map([['app.js', 'x']]))).toEqual([]);
  });

  it('reads a folder with its sub folders, and fails when it is missing', () => {
    const folder = mkdtempSync(path.join(tmpdir(), 'dev-gate-'));
    made.push(folder);
    writeFileSync(path.join(folder, 'a.js'), 'one');
    expect(readBuilt(folder).size).toBe(1);
    expect(() => readBuilt(path.join(folder, 'none'))).toThrow(/run the build/);
  });

  it('fails the check on a marker and passes a clean folder', () => {
    const folder = mkdtempSync(path.join(tmpdir(), 'dev-gate-'));
    made.push(folder);
    writeFileSync(path.join(folder, 'a.js'), 'clean');
    expect(main(['absent', folder])).toBe(0);
    writeFileSync(path.join(folder, 'b.js'), `x${MARKERS[0]}`);
    expect(main(['absent', folder])).toBe(1);
  });

  it('refuses an unknown mode', () => {
    expect(() => main(['bogus'])).toThrow(/Usage/);
  });
});

const sources = (folder: string): string[] =>
  readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(folder, entry.name);
    if (entry.isDirectory()) return sources(full);
    return /\.(ts|svelte)$/.test(entry.name) && !entry.name.endsWith('.test.ts')
      ? [full]
      : [];
  });

describe('the bridge sits behind the build switch', () => {
  const client = sources('src/client');
  const outside = client.filter((file) => !file.startsWith('src/client/dev/'));

  it('only src/client/dev-bridge.ts loads src/client/dev/', () => {
    const loaders = outside.filter((file) =>
      /['"]\.\/dev\/|\/dev\/bridge/.test(readFileSync(file, 'utf8')),
    );
    expect(loaders).toEqual(['src/client/dev-bridge.ts']);
  });

  it('loads it by a dynamic import inside the switch, never by a static import', () => {
    const text = readFileSync('src/client/dev-bridge.ts', 'utf8');
    expect(text).not.toMatch(/^import .*['"]\.\/dev\//m);
    expect(text).toMatch(
      /import\.meta\.env\.VITE_NOVA_DEV === '1'\)\s+void import\('\.\/dev\/bridge\.ts'\)/,
    );
  });

  it('reads the flag nowhere else, so no other code can depend on it at run time', () => {
    const readers = outside.filter((file) =>
      readFileSync(file, 'utf8').includes('VITE_NOVA_DEV'),
    );
    expect(readers).toEqual(['src/client/dev-bridge.ts']);
  });

  it('the server does not know the bridge', () => {
    const server = sources('src/server').concat(sources('src/core'));
    expect(
      server.filter((file) =>
        /__novaDev|dev\/bridge/.test(readFileSync(file, 'utf8')),
      ),
    ).toEqual([]);
  });
});
