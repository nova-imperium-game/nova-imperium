---
type: log-entry
date: 2026-12-14T22:10
kind: Decision
issues: [483]
---

#483, the time of a pull request: the owner chose one mutation run at a time and at most 8 shards at a time, the heaviest shard first, so 12 jobs stay free for pull requests; the complete Sunday run takes longer (see [Unit tests and the CI](/ops/testing/unit-and-ci.md)).
