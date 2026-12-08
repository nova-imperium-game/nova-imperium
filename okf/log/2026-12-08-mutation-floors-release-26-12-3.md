---
type: log-entry
date: 2026-12-08T04:45
kind: Decision
issues: [882]
---

The complete mutation run of the release pull request of 26.12.3 found five files under their floor that the pull requests of their changes had not shown, because a pull request mutates its changed files with the tests of the shard only (#882). They get tests that pin the texts, the key of an IPv6 network, the start position and the recheck of the interceptions when the settings are saved. No floor is lowered. A check that runs the floor of every changed file on a pull request is left open.
