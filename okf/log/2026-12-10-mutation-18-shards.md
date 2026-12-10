---
type: log-entry
date: 2026-12-10T14:55
kind: Decision
issues: [902, 483]
---

#902: 18 shards instead of 24. The organisation is on GitHub Free (owner, 2026-12-10), which allows 20 concurrent jobs [U]; with 24 shards at least 4 would wait until others end, so the night run could grow longer. A complete run needs about 44 h of job time, so its floor with 20 jobs is 2 h 12 and about 3 h with the measured spread [U]; only less job time reaches the 1 h 50 of #483, which the owner decides (see [Mutation tests and shards](/ops/testing/mutation-tests.md)).
