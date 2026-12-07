---
type: log-entry
date: 2026-12-07T18:20
kind: Decision
issues: [400]
---

The server part of the start place choice (#400) is built behind the admin switch „Startplatz-Wahl“ (off by default) and the setting „Mindestabstand der Startplaneten“ (0 to 20, default 1). While it is on, a new round and a registration place no planet except for the admin, `chooseStart` takes galaxy and system and draws the position, and a player without a planet gets only the choice. See [New round with a start place](/features/start-choice.md).
