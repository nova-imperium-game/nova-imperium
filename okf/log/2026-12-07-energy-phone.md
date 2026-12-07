---
type: log-entry
date: 2026-12-07T18:40
kind: Code
issues: [488, 409]
---

#488 (owner, 2026-11-28), D1 to D7 as decided in `okf/architecture/performance-audit.md`:

* **D1** `clock.ts` runs no timer while the tab is hidden (the tick and the poll are cleared on `visibilitychange`); when it is shown again it ticks once (countdowns, bar) and loads the state; a countdown that ran out meanwhile starts the reload.
* **D2** The resource bar is mounted once (`logic/bar-state.svelte.ts`, a reactive `snapshot` prop), so the tick writes only changed texts. A mounted list is drawn anew only when `listSignature` (`logic/list-signature.ts`: affordability of every next level, largest yard order) changes, or a countdown or running bar of the list needs it. [V] While an upgrade bar runs, the list is still drawn every second: `progress.value` may only be written through the list (guard `field-writes`).
* **D3** `client/energy.ts`: the class `anim-paused` (hidden tab, or battery below 20 % without charging via the Battery Status API) and `pl-off` (IntersectionObserver, per planet) pause the planet animations in CSS (`animation-play-state`). „Animationen“ and „Bewegung reduzieren“ are unchanged.
* **D4 to D6** `e2e/energy-measure.spec.ts` (tag `@energy`, project `energy` only with `ENERGY=1`, Pixel 7, CPU 4× slower) measures four scenarios (overview idle, tab hidden, list idle, a few view changes) in a window of 60 s, median of 3 runs. `scripts/energy-gate.ts` holds counts without a margin and times with +50 %. It runs in `energy-nightly.yml` (04:47 UTC); the loop reads it as a night workflow (`scripts/loop-github.ts`). [V] It is not part of the night proof of the release pull request (a timing measure must not block a release); open point.
* **D7** The limits are `e2e/energy-limits.json`. It starts empty: a metric without a limit does not fail and is reported. The file is to be written from the first run on `main` (summary and artifact of the night run) and then only lowered; the owner raises. [U] A test that the file may not rise against `main` is not built yet.

Measured locally (window 20 s, CPU 4×, median of 3), before → after: overview idle layouts 20 → 0, style recalculations 21 → 2, DOM changes 205 → 5, task time 392 → 180 ms; tab hidden layouts 20 → 0, DOM changes 200 → 0; list idle DOM changes 305 → 6, script time 438 → 93 ms; requests unchanged (5; the poll every 4 s goes with #409).

Bundle budget `app.js` raised from 181,700 to 185,562 bytes (+2.1 %, below 5 %).
