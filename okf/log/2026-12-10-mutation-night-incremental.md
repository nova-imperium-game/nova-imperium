---
type: log-entry
date: 2026-12-10T17:30
kind: Decision
issues: [902, 483]
---

#902: the night mutation run is incremental from Monday to Saturday and complete on Sunday (owner, 2026-12-10; the aim of 1 h 50 of #483 stays). Two schedules in `mutation.yml`; the incremental nights keep the stable plan, start from each shard's cache and run `drop-static` first, as the incremental job of `ci.yml`; Sunday and „Run workflow“ run complete and split anew. A change only in a file that is neither mutated nor a test is seen on Sunday at the latest. Label `kein-changelog` (see [Mutation tests and shards](/ops/testing/mutation-tests.md)).
