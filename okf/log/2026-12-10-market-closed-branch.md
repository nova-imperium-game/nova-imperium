---
type: log-entry
date: 2026-12-10T13:50
kind: Decision and code
issues: [375, 404]
---

Open point O47 built: the „closed“ branch of `marketPage` is gone (owner, 2026-11-25, comment on #375).

* **[E]** In a state without the prices of the market the page „Marktplatz“ shows only its heading, no notice (owner, 2026-12-10, decision card). A round with the market off does not mount the view (#404); the server still refuses a trade with „Der Marktplatz ist in dieser Runde geschlossen.“
* The frozen reference view of `src/test/market-reference.test.ts` follows the change on purpose.
