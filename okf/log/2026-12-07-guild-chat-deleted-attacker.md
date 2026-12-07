---
type: log-entry
date: 2026-12-07T16:40
kind: Decision
issues: [529]
---

A deleted attacker is named „gelöschter Spieler“ in the attack event of the guild chat (owner, 2026-11-30, #529; confirmed 2026-12-07). The name is resolved on reading (`src/core/guild-chat.ts`), so stored events show the new text; the fleet arrival and „ehemaliges Mitglied“ are unchanged. O17 is settled. Abuse potential: none, the text only replaces a label. See [Guild chat](/features/guild-chat.md).
