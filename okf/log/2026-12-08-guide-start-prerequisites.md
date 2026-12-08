---
type: log-entry
date: 2026-12-08T18:23
kind: Decision
issues: [885]
---

The guide „Erste Schritte“ (#885) followed neither the Promethium costs nor the prerequisites of the first ship: a new player has no Promethium, but the Scholarium and the Servitorenschmiede cost it, and the Frachtläufer needs the Brennkammer, which needs Machina-Energetik. The steps now name the Promethium-Raffinerie first and research before the ship; every number and requirement comes from the catalog. A deterministic test in `pages.values.test.ts` walks the steps and fails when a step names an entry whose prerequisites, or whose Promethium, the steps before it do not reach. The wording is a draft for the owner like the rest of the guide ([V], see [Lexicanum texts](/features/lexicanum-texts.md)). Abuse potential: none, text only.
