---
type: log-entry
date: 2026-12-06T16:31
kind: Decision
issues: [214, 824]
---

Pattern 7 gets a deterministic check (`scripts/pattern-structure.ts`, ratchet `ratchets/pattern-07-actions.txt`, run by `pnpm lint:patterns`): every action of `ACTIONS` must be named in [Checks of the server actions](/architecture/action-checks.md). The audit of #214 knew 33 actions, today there are 80; the 30 without a row are the starting list, and it may only shrink (#824). [V] A name counts as audited when a code span of the audit holds exactly the action name.
