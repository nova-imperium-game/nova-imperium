---
type: log-entry
date: 2026-12-28T11:39
kind: Decision and code
issues: [953, 940, 933, 936, 937, 939, 946, 945, 934, 15, 263]
---

Dependency updates of Renovate collected into one pull request (#953) for the second release after 26.12.5 (owner, 2026-12-28, [E]: a decided exception to taking the updates one at a time, for this release only, like the one of 2026-11-21): #940 (pnpm 12.31.0), #933 (smtp-server 3.23.1), #936 (nodemailer 10.6.11), #937 (knip 6.58.0), #939 (Svelte 5.63.0), #946 (qs 6.17.2), #945 (digest of `node:26-slim`) and #934 (Vite 8.4.6), one commit each with exactly the versions and digests of their branches; every package version that differs from the lockfile of `main` is one of their lockfile diffs. With them the bundle budget of `LevelTable.js` goes down to 54170 bytes, which the CI of #934 asked for. Merged only after the release before it is published (owner, 2026-12-28). Not included: #15 (TypeScript 7, a major version that waits for the owner, #263). No changelog fragment: players cannot notice the updates.
