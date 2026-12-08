---
type: log-entry
date: 2026-12-08T08:35
kind: Decision
issues: [882, 887]
---

The release run of 26.12.3 found one file left under its mutation floor after #882: `request.ts`, because `networkOf` held default values that are never read. The function is written with `indexOf` and the zone id is cut with `replace`, so the equivalent mutants are gone and the floor of 97.18 % stays (#887).
