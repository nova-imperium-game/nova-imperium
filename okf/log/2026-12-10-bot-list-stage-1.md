---
type: log-entry
date: 2026-12-10T14:05
kind: Decision
issues: [468]
---

Stage 1 of the automation check (#468) is built: the list „auffällige Spieler“ in the tab „Automatisierung“, computed every hour for every player over the last 24 hours from four signals (share outside active play time, hits of the action limit, a narrow middle half of the gaps, active hours), each threshold an admin setting with a starting value [V]. A player who lands on the list while the check is „Aus“ is set to „Prüfen“, without a brake.

* **[E]** (owner, 2026-12-10) The automatic „Prüfen“ sends no report to the player; the message on landing comes with its own switch in stage 2.
* **[V]** The admin's „Aus“ holds until the player leaves the list and lands anew; the stage the list set stays when the player leaves it.
* Details and the starting values: [Automation check](/features/bot-check.md).
