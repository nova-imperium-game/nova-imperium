---
type: log-entry
date: 2026-12-07T21:40
kind: Decision
issues: [468]
---

„Zweistufig“ for the automation check (#468) is taken as recommended [V]: two releases. Stage 1: the list „auffällige Spieler“ with its four signals, the admin settings for the thresholds, and the stage control reduced to „Aus“ and „Prüfen“ (the list sets „Prüfen“ automatically, decision 8). Stage 2: the brake („leichte“ and „starke Bremse“ with the refusal hint) and the browser signals with their deletion. Reason: stage 1 uses data the server keeps anyway and changes nothing for a player, so it carries no abuse or data-protection risk; stage 2 slows players down and collects new data, and is reviewed apart. The deeper analyses of decision 4 (reaction time, sequences, rhythm over weeks) belong to stage 1 only where they need no new data, else to stage 2. Stage 1 is built only if time is left before the next release; otherwise it goes into the release after that. See [Automation check](/features/bot-check.md).
