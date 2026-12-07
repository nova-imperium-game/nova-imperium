---
type: log-entry
date: 2026-12-07T21:23
kind: Decision
issues: [825]
---

Patterns 1 and 9 (#825) get a deterministic check, as the owner released the recommendations (2026-12-07, in the project thread: „nimm deine empfehlungen“). **Pattern 1:** a comparison or `case` with the key of a catalog entry outside `src/features/` and the rule modules `src/core/components/` is a violation, a ratchet `ratchets/pattern-01-catalog.txt` run by `pnpm lint:patterns`; the keys are the folders of `src/features/` with an `entry.ts`. [V] Today one finding, `survey` in `src/client/logic/report-body.ts`, a report type that shares the name of an entry. **Pattern 9:** no new sink check, since `html-sinks.json` already holds every place that writes HTML; `src/test/catalog-views.test.ts` adds that a file that is or mounts `CatalogList` or `ProducerTable` has no entry there.
