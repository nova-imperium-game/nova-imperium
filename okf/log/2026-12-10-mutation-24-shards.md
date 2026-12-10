---
type: log-entry
date: 2026-12-10T14:10
kind: Decision
issues: [902, 483]
---

#902: the complete mutation run of the night runs in 24 shards instead of 12, and its plan splits every entry anew (`plan --rebalance`), because the run took 5 h 10 to 5 h 28 against the 6 h limit of a job. The owner chose this of three options on 2026-12-10 after the measurement showed that the weights foretell a shard badly (the same 42 entries took 261 and 150 minutes), so a better plan alone helps little and the aim of 1 h 50 of #483 is not met (expected 2 h 30 to 2 h 45, [U]). The partial run of a pull request keeps at most 12 parts. Label `kein-changelog` (see [Mutation tests and shards](/ops/testing/mutation-tests.md)).
