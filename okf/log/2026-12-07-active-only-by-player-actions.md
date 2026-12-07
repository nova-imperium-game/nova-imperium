---
type: log-entry
date: 2026-12-07T16:30
kind: Decision
issues: [855, 468]
---

Issue #855: a player showed „Aktiv“ all night with only the app open. The writes the page sends by itself (`read`, `seeGuildChat`, `readPrivateMessages`, class `auto`; reads of class `view`) set the public activity and the account's last activity as if they were manual actions. **[V]** A manual action in [Activity indicators](/features/activity-indicators.md) is now only an action of class `change` or `click` (`countsAsPlayAction`, the rule of [Own activity](/features/own-activity.md)); `auto`, `view` and unknown names set none. The night rest and the automation check (#468) use the journal and `countsAsPlayAction`, not the markers, and are not affected. Peter asked for the fix on 2026-12-07 (the app must not count as active only because it is open).
