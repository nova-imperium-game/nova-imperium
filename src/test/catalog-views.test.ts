// Pattern 9 (#825, owner, 2026-12-07): the catalog views are generic Svelte
// components, never HTML written by hand. A file of the client that is such a
// view, or that mounts one (it names `CatalogList` or `ProducerTable`), may
// hold no sink of HTML: html-sinks.json lists none of them. The sinks of the
// other files stay a decision of their own (html-sinks.test.ts).
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(import.meta.dirname, '../..');
const GENERIC = ['CatalogList', 'ProducerTable'] as const;

/** The files of src/client that are or mount a generic catalog view. */
function catalogViewFiles(files: Record<string, string>): string[] {
  return Object.entries(files)
    .filter(([file, text]) =>
      GENERIC.some(
        (name) => path.basename(file).startsWith(name) || text.includes(name),
      ),
    )
    .map(([file]) => file)
    .sort();
}

describe('the catalog views of the client (pattern 9, #825)', () => {
  it('are the files that are or mount CatalogList or ProducerTable', () => {
    expect(
      catalogViewFiles({
        'src/client/a/CatalogList.svelte': '',
        'src/client/b.ts': "import X from './ProducerTable.svelte';",
        'src/client/c.ts': 'const a = 1;',
        'src/client/producer-table.ts': '',
      }),
    ).toEqual(['src/client/a/CatalogList.svelte', 'src/client/b.ts']);
  });

  it('hold no sink of HTML: html-sinks.json lists none of them', () => {
    const files = Object.fromEntries(
      readdirSync(path.join(ROOT, 'src/client'), {
        recursive: true,
        encoding: 'utf8',
      })
        .filter((file) => /\.(ts|svelte)$/.test(file) && !/\.test\./.test(file))
        .map((file) => `src/client/${file.split(path.sep).join('/')}`)
        .map((file) => [file, readFileSync(path.join(ROOT, file), 'utf8')]),
    );
    const found = catalogViewFiles(files);
    expect(found.length, 'the catalog views exist').toBeGreaterThan(2);
    const listed = Object.keys(
      JSON.parse(readFileSync(path.join(ROOT, 'html-sinks.json'), 'utf8')),
    );
    expect(found.filter((file) => listed.includes(file))).toEqual([]);
  });
});
