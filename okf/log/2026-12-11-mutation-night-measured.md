---
type: log-entry
date: 2026-12-11T23:10
kind: Docs
issues: [902, 483]
---

#902: measured run times of the night mutation run after the change to 18 shards and incremental weekday nights. Complete runs 4 h 27 and 4 h 44 (about 52 h of job time, not the 3 h estimated); the first incremental night 1 h 42, set by one shard that ran 147 static mutants again (`drop-static`). The incremental night meets the 1 h 50 of #483 by 8 minutes (see [Mutation tests and shards](/ops/testing/mutation-tests.md)).
