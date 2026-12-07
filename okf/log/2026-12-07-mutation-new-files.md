---
type: log-entry
date: 2026-12-07T11:40
kind: Decision
issues: [845, 627, 838]
---

The owner decided on 2026-12-07 (#845, recommendation taken: "ja") that a new mutated file carries its own mutation score. Since #627 a pull request runs no mutation job, so seven new files and `arrival.ts` reached `main` below their floor and blocked the release 26.12.2 (#838). Now the pull request that adds a file under the `mutate` globs adds `mutation-scores/<path>.txt` with the score of a local Stryker run (at least 80 %, 90 % for a security file); the check `pnpm lint:new-score` (`scripts/new-file-score.ts`, in the CI job „Lint, types, unit tests with coverage, build“) fails without it. The score is a claim and no floor: floors still come only from a complete CI run, and the nightly run decides. Open: the floors script does not yet remove the score file of a file that has its floor.
