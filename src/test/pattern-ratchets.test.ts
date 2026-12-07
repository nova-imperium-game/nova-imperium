// The ratchets of the patterns hold today's findings (#546). This test
// compares the ratchet files with the real source tree, so it does not run
// under Stryker: its instrumented copies of the files change the counts
// (ci-scope.json, table `stryker`; nightly run 47005464888). The checks
// themselves are tested on fixtures in pattern-checks.test.ts.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { findAll, PATTERNS, ratchets } from '../../scripts/pattern-checks.ts';
import { structureRatchets } from '../../scripts/pattern-structure.ts';
import { parseCounts } from '../../scripts/ratchet.ts';

describe('the ratchets of the patterns (#546)', () => {
  it("have one file per pattern in ratchets/, each with today's findings", () => {
    expect(PATTERNS.map((pattern) => pattern.number)).toEqual([
      1, 2, 3, 4, 5, 6, 8,
    ]);
    const everything = findAll(process.cwd());
    for (const ratchet of ratchets()) {
      const number = PATTERNS.find(
        (pattern) => pattern.file === ratchet.file,
      )?.number;
      if (number === undefined) continue;
      expect(
        parseCounts(readFileSync(ratchet.file, 'utf8'), ratchet.file),
        ratchet.file,
      ).toEqual(everything.get(number));
    }
  });

  it('hold the structure checks too, each with the findings of the tree', async () => {
    for (const ratchet of structureRatchets())
      expect(
        parseCounts(readFileSync(ratchet.file, 'utf8'), ratchet.file),
        ratchet.file,
      ).toEqual(await ratchet.find(process.cwd()));
    expect(ratchets()).toHaveLength(
      PATTERNS.length + structureRatchets().length,
    );
  });
});
