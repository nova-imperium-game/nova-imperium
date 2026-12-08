---
type: log-entry
date: 2026-12-08T18:05
kind: Decision
issues: [891]
---

The owner asks for a development variant of the interface that an AI agent can drive and watch (Playwright console or MCP, screenshots and video), with ids and descriptions for every element, and nothing of it in production, because a player could write a bot with it (#891; owner, 2026-12-08, in the project thread).

* **[E]** The bridge is **dev only**: `src/client/dev/` is loaded by one dynamic import in `src/client/dev-bridge.ts`, behind `import.meta.env.VITE_NOVA_DEV === '1'`. Vite replaces the flag while it builds, so a production build has no import, no chunk and no marker (#891; owner, 2026-12-08).
* **[E]** Proof, deterministic and in the CI: `node scripts/dev-bridge-gate.ts absent` scans every file of `dist/public` for the markers `__novaDev` and `VITE_NOVA_DEV`; `probe` builds once with the flag and requires the marker, so a renamed marker cannot blind the gate; the unit test `src/test/dev-bridge-gate.test.ts` pins the source rules (only `dev-bridge.ts` loads `dev/`, never a static import, the flag is read nowhere else, the server knows nothing of it); `e2e/dev-bridge.spec.ts` checks the page in the E2E run: no `window.__novaDev` in the production build (#891; owner, 2026-12-08).
* **[V]** API `window.__novaDev`: `describe()` (every usable element with a stable id: `data-testid`, else the element id, else role and name, repeats numbered `~2`), `click(id)` with the events of a mouse, `fill(id, text)`, `state()`, `exec(op, args)`. Pattern from research: agents read the accessibility tree (role and name), so names and stable hooks come first; a canvas has no tree, so it needs an explicit registry (done in the V3 study, design repo issue 28 and `dev/`).
* **[V]** The classic interface has no map, so it has no zoom or entity list; the bridge covers the views and their elements. The V3 study has the entity list with three zoom levels (close, mid, max) and zooms with real wheel events on the map, the path a player uses; its bridge lives in the design repo (`dev/`) and may use the artifact database to show the commands live.

Abuse potential: a bot interface for players exists only if the bridge ships; the gates above fail the build then. The bridge reads and clicks what the interface shows and sends no request of its own, so a dev build against a test server gives no advantage the interface does not.

* **[V]** The build names its fonts and style in the folder it writes (`options.dir`), not always in `dist/public`; before, the probe build renamed the fonts of the production build a second time. `probe` now fails when `dist/public` changes (#891).

Use: `VITE_NOVA_DEV=1 pnpm build`, start the server, then in Playwright (or Playwright MCP) `await page.evaluate(() => window.__novaDev.describe())`, `__novaDev.click('<id>')`, `__novaDev.fill('<id>', 'text')`, `__novaDev.state()`; screenshots and video come from Playwright. Never deploy that build.
