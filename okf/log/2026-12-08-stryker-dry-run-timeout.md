---
type: log-entry
date: 2026-12-08T19:10
kind: Decision
issues: [894]
---

The nightly complete mutation run of 2026-12-08 stopped in the initial test run of shard 8 (#894): a property test of `producerRows()` timed out at 5 s, so no file was checked against its floor. The cause is that the timeout of 30 s, added to the normal suite with the two projects, stood in `vitest.config.ts` and not in `vitest.base.ts`, which Stryker's configuration shares, so Stryker's instrumented dry run kept the default of 5 s. The timeout now lives in the shared base, and a test in `stryker-tests.test.ts` fails when Stryker's configuration has another timeout than the normal one. A hung test still fails after 30 s. See [Release loop](/ops/loop.md).
