---
type: log-entry
date: 2026-12-07T21:36
kind: Decision
issues: [859, 863]
---

The E2E spec of the admin event log failed twice in the merge queue of #859 (the „Kampfdetails“ did not open) and could not be reproduced in 24 local runs, alone, after `admin.spec.ts`, on one CPU and on the merged state. The spec now clicks again while the details are closed, so a click that the poll's redraw swallows no longer fails the queue. The cause of the swallowed click in the queue stays open: if it returns after this change, the app is the suspect, not the test (#863).
