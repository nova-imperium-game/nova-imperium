// The structure checks of the patterns (#824): the pure parts on fixtures. The
// ratchet files against the real tree are in pattern-ratchets.test.ts.
import { describe, expect, it } from 'vitest';
import {
  ACTIONS_RATCHET,
  AUDIT,
  actionNames,
  COMPONENTS,
  COMPONENTS_RATCHET,
  structureRatchets,
  unaudited,
  untested,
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

  it('has a ratchet on the file the pattern page names', () => {
    const [ratchet] = structureRatchets();
    expect(ratchet!.file).toBe(ACTIONS_RATCHET);
    expect(ratchet!.bare).toBe(true);
    expect(ratchet!.header.join('\n')).toContain(AUDIT);
  });
});

describe('pattern 12, tests per component', () => {
  const none = new Set<string>();

  it('wants a test beside the component or in src/core', () => {
    const files = ['a.ts', 'b.ts', 'c.ts', 'a.test.ts', 'b.test.ts'];
    expect(untested(files, new Set(['a.test.ts']), none)).toEqual(['b', 'c']);
    expect(untested(files, none, new Set(['c.test.ts']))).toEqual(['a', 'b']);
    expect(untested(files, new Set([...files, 'c.test.ts']), none)).toEqual([]);
  });

  it('reads only .ts files and never a test as a component', () => {
    expect(untested(['x.test.ts', 'y.md', 'z.svelte'], none, none)).toEqual([]);
    expect(untested(['x.ts.ts'], none, none)).toEqual(['x.ts']);
  });

  it('has a ratchet that names the folder of the components', () => {
    const ratchet = structureRatchets()[1]!;
    expect(ratchet.file).toBe(COMPONENTS_RATCHET);
    expect(ratchet.header.join('\n')).toContain(COMPONENTS);
  });

  it('finds no component of the real tree without a test', async () => {
    expect(await structureRatchets()[1]!.find(process.cwd())).toEqual(
      new Map(),
    );
  });
});
