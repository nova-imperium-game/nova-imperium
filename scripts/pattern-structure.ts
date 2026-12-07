// The structure checks of the patterns (#824, owner, 2026-12-06): checks that
// look at what exists, not at a node of the code, as ratchets that may only
// shrink (scripts/ratchet.ts). They run with the checks of
// scripts/pattern-checks.ts:
//   7 audit   an action of `ACTIONS` that okf/architecture/action-checks.md
//             does not name in a code span: nobody has checked where its
//             rules live (pattern 7, the audit of #214, the guard of #544)
//   12 tests  a component file of src/core/components/ with no test of its
//             own: neither components/<name>.test.ts nor core/<name>.test.ts
//             (pattern 12, #825)
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { Counts, Ratchet } from './ratchet.ts';

/** The audit of the server actions. */
export const AUDIT = 'okf/architecture/action-checks.md';

/** The ratchet file of pattern 7. */
export const ACTIONS_RATCHET = 'ratchets/pattern-07-actions.txt';

/** The actions among <names> that <audit> does not name in a code span. */
export function unaudited(names: readonly string[], audit: string): string[] {
  const named = new Set(
    [...audit.matchAll(/`([^`\s]+)`/g)].map((match) => match[1]!),
  );
  return names.filter((name) => !named.has(name)).sort();
}

/** The names of every declared action, from the generated inputs. */
export async function actionNames(root: string): Promise<string[]> {
  const generated = (await import(
    path.join(root, 'src/core/actions.gen.ts')
  )) as { ACTION_INPUTS: readonly (readonly [unknown, object])[] };
  return generated.ACTION_INPUTS.flatMap(([, inputs]) => Object.keys(inputs));
}

/** The folder of the components. */
export const COMPONENTS = 'src/core/components';

/** The ratchet file of pattern 12. */
export const COMPONENTS_RATCHET = 'ratchets/pattern-12-components.txt';

/**
 * The components among <files> (the file names of the folder of the components
 * and of src/core) that have no test: a component `<name>.ts` needs
 * `<name>.test.ts` beside it or in src/core. A component that holds only types
 * (`offered.ts`) is tested where its rule runs (`src/core/offered.test.ts`).
 */
export function untested(
  components: readonly string[],
  beside: ReadonlySet<string>,
  core: ReadonlySet<string>,
): string[] {
  return components
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts'))
    .map((file) => file.slice(0, -'.ts'.length))
    .filter(
      (name) => !beside.has(`${name}.test.ts`) && !core.has(`${name}.test.ts`),
    )
    .sort();
}

/** The ratchets of the structure checks. */
export function structureRatchets(): Ratchet[] {
  return [
    {
      file: ACTIONS_RATCHET,
      what: 'actions the audit of the server actions does not name',
      bare: true,
      header: [
        `Pattern 7 (okf/architecture/patterns/): the actions of ACTIONS that ${AUDIT} does not name (#824).`,
        'The list may only shrink; only the owner raises a line. Lower it with: node scripts/pattern-checks.ts --write',
      ],
      find: async (root): Promise<Counts> =>
        new Map(
          unaudited(
            await actionNames(root),
            readFileSync(path.join(root, AUDIT), 'utf8'),
          ).map((name) => [name, 1]),
        ),
    },
    {
      file: COMPONENTS_RATCHET,
      what: 'components without a test of their own',
      bare: true,
      header: [
        `Pattern 12 (okf/architecture/patterns/): the files of ${COMPONENTS}/ with no <name>.test.ts beside them or in src/core (#825).`,
        'The list may only shrink; only the owner raises a line. Lower it with: node scripts/pattern-checks.ts --write',
      ],
      find: (root): Counts => {
        const beside = new Set(readdirSync(path.join(root, COMPONENTS)));
        const core = new Set(readdirSync(path.join(root, 'src/core')));
        return new Map(
          untested([...beside], beside, core).map((name) => [
            `${COMPONENTS}/${name}.ts`,
            1,
          ]),
        );
      },
    },
  ];
}
