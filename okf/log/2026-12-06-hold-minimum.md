---
type: log-entry
date: 2026-12-06T09:30
kind: Code
issues: [518, 509, 506]
---

#518 (owner, 2026-12-06): „Wache stellen“ is at least 2 hours, and the admin can change the shortest time. The new round setting `roundHoldMin` (`HOLD_MIN` in `src/core/holding.ts`, order 115, live) takes 1 or 2, default 2; the holding times are now 1, 2, 4, 8, 16 and 32 hours and a round offers those from its shortest up (`holdHoursFrom`). The server refuses a time below it (`holdTimeError` with the shortest of the round), the fleet form lists only the allowed times, and the Lexicanum names them from the round. The owner chose 1 hour as the shortest classic value on the card of this thread; the earlier proposal of 0 hours in #518 is dropped [E]. #509: `hoursLabel(1)` stays and is tested directly (`src/client/views/fleet.test.ts`) [V]. Existing universes read 2 hours without a value, which is the behaviour since #506; `added-round-holdmin.json` allows the new key in the upgrade-state test.
