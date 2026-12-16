---
summary: >-
  A new ADR-0033, Reviews, turns suggested skills into reviews a repository owes: each leaves a committed report that the check reads, fresh against the paths it covers. Recommended: a security review in each pull request.
---

## Why

The `Suggested skills` lines are reading material (ADR-0017): nothing runs them, so a security review happens only when someone asks (#304). `ontrack check` runs shell commands and can only read a trace, so a review must leave one.

## What Changes

- ADR-0033 "Reviews", with `reviews`: a list of entries, each a `kind`, `at` (`pr`, `release`), `paths`, `skill` and `plugin`. Recommended: one `security` entry at `pr`; `code`, `devex`, `accessibility` and `architecture` as examples, preferring skills from Anthropic's marketplace.
- A check that requires a fresh report, with a `covers:` commit and a `## Findings` section, where the paths changed, and the entry's plugin when the repository declares Claude Code.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-catalog`: ADR-0033 joins the catalog.
- `adr-checks`: an ADR-0033 check.

## Impact

`adr/ADR-0033-reviews.md`, `adr/.mdschema.yml`, `checks/ontrack-engineering-check.ts`, its tests, `docs/how-to/impose-reviews.md`, `README.md`.
