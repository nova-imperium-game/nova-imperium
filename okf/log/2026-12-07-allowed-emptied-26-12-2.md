---
type: log-entry
date: 2026-12-07T11:20
kind: Code
issues: [653, 792]
---

The tag 26.12.2 moved the state the upgrade test compares with (#653, layer 2), so the six declared differences of the folder `src/test/upgrade-state/allowed/` matched nothing and the job "Migrations append-only" failed with "listed, but no difference" for every pull request. As the owner decided on 2026-12-03 ("the folder is emptied at each release"), the six files are removed and the folder keeps its `.gitkeep`, as for 26.12.1. The same manual step was needed twice; the guard that empties the folder in the release pull request itself is still open (#792).
