---
type: log-entry
date: 2026-12-07T09:25
kind: Decision
issues: [825]
---

Pattern 12 gets a deterministic check (`scripts/pattern-structure.ts`, ratchet `ratchets/pattern-12-components.txt`, run by `pnpm lint:patterns`): every component file of `src/core/components/` needs a `<name>.test.ts` beside it or in `src/core`. [V] Today no component lacks one, so the ratchet starts empty and a new component without a test fails at once. The first reading of #825, that `offered.ts` had no test, was wrong: it holds only a type and is tested in `src/core/offered.test.ts`.
