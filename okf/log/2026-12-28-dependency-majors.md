---
type: log-entry
date: 2026-12-28T14:55
kind: Decision and code
issues: [953, 263]
---

A second pull request of dependency updates after the collected one (#953), for a release of its own (owner, 2026-12-28, [E]): the majors nodemailer 11.2.0 and fast-check 5.0.1, and the advisories of the documentation website. nodemailer 11 refuses a malformed address instead of repairing it. fast-check 5 runs every property asynchronously: the tests were migrated with its codemod, the shared samples and `sameOn` by hand; seeds and numbers of runs are unchanged. The website gets `website/pnpm-workspace.yaml` with overrides for dompurify, css-select and css-what, because mermaid 12 and svgo 4.1 ask for versions with high advisories; `pnpm audit` finds none left. Not possible yet: mermaid 13 (astro-mermaid 2.2.2 allows up to 12) and TypeScript 7 (#263: typescript-eslint 8.77 and eslint-plugin-sonarjs 4.2 ask for a version below 6.1). No changelog fragment: players cannot notice the updates.
