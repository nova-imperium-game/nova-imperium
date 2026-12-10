---
type: log-entry
date: 2026-12-10T14:10
kind: Decision
issues: [627, 899, 887]
---

A branch checks its changed mutated files before a push with `pnpm test:mutation:changed` (`scripts/mutation-local.ts`): the files of the partial plan, the Stryker configuration and the test set of the complete run (only `mutate` differs, no incremental file) and the gate `mutation-gate.ts --partial` with the same floors. It takes no test filter. Since #627 a pull request runs no mutation job, so the premise of #899 (a CI job „Mutation tests (changed files)“ with another test set) did not hold; what happened was a local run with the http tests only (#887), taken after the fix, so no difference of test sets is measured. Tests in `src/test/mutation-local.test.ts` pin that the local configuration equals the one of a shard of the complete run and that the floor check is the same. [V] Owner decision pending in the thread: recommended option taken.
