// The structure checks of the patterns (#824): the pure parts on fixtures. The
// ratchet files against the real tree are in pattern-ratchets.test.ts.
import { describe, expect, it } from 'vitest';
import {
  ACTIONS_RATCHET,
  AUDIT,
  actionNames,
  structureRatchets,
  unaudited,
} from '../../scripts/pattern-structure.ts';

describe('pattern 7, the audit of the server actions', () => {
  it('names an action when a code span of the audit holds exactly its name', () => {
    expect(unaudited(['build', 'sonarScan'], '| `build` | core |')).toEqual([
      'sonarScan',
    ]);
    expect(unaudited(['build'], 'build, `builds`, `build now`')).toEqual([
      'build',
    ]);
    expect(unaudited(['b', 'a'], '')).toEqual(['a', 'b']);
    expect(unaudited([], '`a`')).toEqual([]);
  });

  it('reads the declared actions of the real tree', async () => {
    const names = await actionNames(process.cwd());
    expect(names).toContain('build');
    expect(new Set(names).size).toBe(names.length);
  });

  it('has one ratchet, on the file the pattern page names', () => {
    const [ratchet, ...rest] = structureRatchets();
    expect(rest).toEqual([]);
    expect(ratchet!.file).toBe(ACTIONS_RATCHET);
    expect(ratchet!.bare).toBe(true);
    expect(ratchet!.header.join('\n')).toContain(AUDIT);
  });
});
