---
type: log-entry
date: 2026-12-07T17:00
kind: Decision
issues: [861]
---

Security audit of 2026-12-07 (requested by the owner, issue #861). [V] The rate limits per client address count an IPv6 address by its /64 network (`rateKey`, `src/server/http/request.ts`), an IPv4-mapped address as the IPv4 address, so a client cannot restart a limit by rotating addresses of its own network. [V] `runAction` checks every admin action once (`requireAdmin`), as a second line behind the handlers; `src/server/game/admin-actions.test.ts` refuses each admin action for a player. See [Security measures](/security/review.md).
