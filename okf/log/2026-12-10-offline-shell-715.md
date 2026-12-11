---
type: log-entry
date: 2026-12-10T13:50
kind: Code
issues: [715, 482, 614]
---

#715 (owner, 2026-12-10: released for building; the decisions of 2026-12-03 carried over from #482): the offline shell of `okf/log/2026-12-03-offline-shell.md` is brought onto `main` from the branch `claude/offline-shell`. Changes against that branch:

* The start parts of #614: `src/client/boot.ts` declares the part `offline` (order 45, after `maintenance`), which registers the worker and starts the page again when the server answers; `main.ts` names no module.
* **[V]** No answer at the start (`hasNoAnswer` in `src/client/offline.ts`) is, besides the `TypeError` of a failed fetch, a call out of its time (D2, `isLostAnswer` of `src/client/logic/transport.ts`) and a 502, 503 or 504 of a proxy; before, both showed the login for a session that was only out of reach. A refusal, a 500 of the server itself, a 401 and a maintenance are answers. Asked to the owner in the thread of #715.
* **[V]** The offline shell has no switch per round: the worker is registered before any sign-in, so no round is known (`okf/ops/feature-switches.md`). Asked to the owner in the thread of #715.
* **[E]** „Within 1 s“ holds for a device without a connection (the fetch fails at once); a server that does not answer at all leaves the page load waiting as long as the browser waits, the worker has no time limit of its own, so a slow network never gets the shell of an older build (owner, 2026-12-10, decided through the project coordinator on the owner's behalf: variant A of the thread of #715).
* The budget of `push-worker.js` is 1216 bytes gzip (owner, 2026-12-03, `owner-review`); the build measures 1220, within the 2 % of `scripts/budgets.ts`.
* Abuse potential: none for the game; the cache holds only the page, the entry script, the style and the fonts of the build, no call of `/api/` and no state of a player (`e2e/pwa.spec.ts`).
