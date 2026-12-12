---
type: log-entry
date: 2026-12-12T01:50
kind: Code
issues: [483, 552]
---

#483, the time of a pull request: the unit run in another time zone (#552) is a job of its own next to check, and the nightly mutation run starts at most 14 shards at a time, so pull requests no longer wait for a runner while it runs in the day (see [Unit tests and the CI](/ops/testing/unit-and-ci.md)).
