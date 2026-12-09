---
type: log-entry
date: 2026-12-09T07:32
kind: Code
issues: [483, 902]
---

D4 of #483 (owner, 2026-11-28 and 2026-12-03): the E2E suite runs in six parts, not four. The times of the last complete night run (run 48053233614: parts of 5 to 8 min, 25.2 min of test time in 352 tests) were read from the job logs and planned with `scripts/e2e-shards.ts plan` into six parts of 4.0 to 4.3 min of test time each (`e2e/shards.json`); the matrix of `ci.yml` follows `PARTS`, and a selection of a pull request gets the same number. The proof of order independence is the night run: it shuffles the order of the files with Playwright's `--shuffle` and the number of the run as the seed, and logs the seed (`Shuffle seed of this part`), so a spec that depends on another fails there with the seed to repeat it; a test pins that step of the workflow. A local full run was not possible here (about 25 min for 130 tests on the machine of the builder, and a run does not outlive the session), so the first three night runs after the merge are the three shuffled runs of D4. What stays open in #483: the nightly complete mutation run takes 5 h 28 min against the aim of 1 h 50 and stands 32 min below the limit of 6 h of one job (#902). See [E2E tests](/ops/testing/e2e.md).
