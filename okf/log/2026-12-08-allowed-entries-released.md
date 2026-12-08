---
type: log-entry
date: 2026-12-08T10:55
kind: Decision
issues: [792]
---

The declared upgrade differences (`src/test/upgrade-state/allowed/`) are no longer emptied by hand at each release. The compare with the last release leaves out every entry that the release tag holds unchanged (`readLive` in `allowed.ts`): such an entry was declared for the upgrade from an earlier release, so it can neither cover a difference nor be "listed, but no difference". An entry that is new or changed after the tag counts as before, so the check is not weaker: a difference without a live entry still fails, and so does a live entry that matches nothing. The release pull request stays metadata only, because the cleanup needs no release step. Released entries may be deleted whenever convenient; the nine of 26.12.3 are deleted with this change (#792).
