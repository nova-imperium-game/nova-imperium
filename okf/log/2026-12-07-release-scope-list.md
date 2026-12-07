---
type: log-entry
date: 2026-12-07T16:55
kind: Decision
issues: [530]
---

The release pull request now carries the section „Issues of this release“ (#530, owner decision of 2026-11-30, O24): every issue the merged pull requests close, with its labels, „außerhalb des Umfangs“ for one that never was `ready`, and „Ausnahme des Owners“ for one with an owner comment starting with „Ausnahme“. Built in `scripts/release-scope.ts`, tested in `src/test/release-scope.test.ts`. [V] The reading of „scope“ is the issue's `ready` history; „labelled after the release was planned“ is open [U] (no machine-readable plan). See [Branching and release](/ops/branching-release.md).
