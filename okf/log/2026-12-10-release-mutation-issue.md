---
type: log-entry
date: 2026-12-10T13:50
kind: Decision
issues: [900]
---

The complete mutation run of a release pull request now opens or updates one issue, "Mutation run of the release pull request #<n> failed", as soon as its plan, a shard or the merge and gate job fails (job `release-mutation-issue` in `ci.yml`). The issue names the three results and every file below its floor when the merged report exists, and carries the labels `bug` and `blocks-ci`, so `pnpm loop:queue` puts it on the first stage without a „Geklärt“. The job is not part of the CI Gate. A test in `src/test/ci-release.test.ts` runs its shell with a stub of `gh`. [V] Source: retrospective of 26.12.3 (#900), recommended guard taken as proposed.
