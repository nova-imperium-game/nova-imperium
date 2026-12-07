---
type: log-entry
date: 2026-12-07T16:24
kind: Decision
issues: [843]
---

While a release pull request is open, `pnpm loop:queue` marks every own pull request that closes no `bug` and no `blocks-ci` issue as "hold until the tag" (design studies excepted), because every merge into main rebuilds the release pull request and cancels its complete mutation run (retrospective of 26.12.2). [V] Source: #843, recommended guard taken as proposed; the set of what may still merge (a fix of a `bug` or `blocks-ci` issue) is the thread's reading of "fixes it needs". Security updates of Renovate are not own pull requests and stay as they were. Open: after a fix of a red nightly mutation run the loop starts `mutation.yml` by hand at once, so the release pull request can reuse the complete run of its base; that is a step of the coordinator, not of the script.
