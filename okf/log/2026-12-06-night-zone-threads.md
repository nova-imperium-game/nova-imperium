---
type: log-entry
date: 2026-12-06T17:00
kind: Decision
issues: [827]
---

The nightly mutation run 47639114490 failed in all 12 shards because one test of the night protection was red in the dry run of Stryker, which runs the tests in worker threads. There a change of `TZ` does not reach the zone the runtime resolves, so the zone of the server stayed UTC although the test had set Europe/Berlin. The server now reads `TZ` as its thread sees it before it asks the runtime, and a test starts a worker thread to pin it; an unknown name falls back to UTC ([Config](/ops/config.md), #827).
