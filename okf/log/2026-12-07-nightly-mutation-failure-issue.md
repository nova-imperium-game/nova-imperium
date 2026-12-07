---
type: log-entry
date: 2026-12-07T11:27
kind: Decision
issues: [844]
---

The nightly mutation run (`mutation.yml`) now opens or updates one issue, "Nightly mutation run failed before the gate", when its plan, a shard or the merge job fails before the gate opens (a failed gate keeps its own issue). The job `failure-issue` runs on main only and is pinned by a test in `src/test/ci-release.test.ts`: it needs every other job of the workflow and reaches the issue step. [V] Source: retrospective of 26.12.2 (#844), recommended guard taken as proposed.
