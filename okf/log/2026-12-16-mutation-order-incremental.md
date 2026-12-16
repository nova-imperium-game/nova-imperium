---
type: log-entry
date: 2026-12-16T15:00
kind: Fix
issues: [483]
---

#483: an incremental night orders its shards by what it tests again (static mutants not killed, mutants without coverage), not by the complete weights; the first weekday night with 8 shards took 2 h 08 because its two longest shards started late. The weights keep each mutant's status for this (see [Unit tests and the CI](/ops/testing/unit-and-ci.md)).
