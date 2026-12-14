---
summary: >-
  Stop publishing the governance-check alias. Every shipped check: line has called ontrack-engineering-check since the rename, so the alias has done its job.
---

# Proposal

## Why

`rename-check-command` kept `governance-check` as a second `bin` entry for one
version, so that ADR copies imported before the rename kept running. Every
shipped `check:` line has called `ontrack-engineering-check` since, and this
repository's own copies in `docs/adr/trivoallan/` do too. The alias has done
its job (issue #129).

## What Changes

- **BREAKING**: `package.json` no longer publishes `governance-check`. A
  repository whose imported ADRs still say `npx --no-install governance-check`
  must re-import them before it upgrades.
- The specs that still name the old command name the new one, and
  `adr-checks` loses the alias sentence and its "Old name still runs" and
  "Both names installed" scenarios.

## Capabilities

### Modified Capabilities

- `adr-checks`, `adr-catalog`, `ci`, `dependency-updates`, `readme`,
  `repo-tooling`: the command is named `ontrack-engineering-check`, and only
  that name is installed.

## Impact

- Edited: `package.json` and `package-lock.json` (`bin`),
  `checks/ontrack-engineering-check.test.ts`.
- Consumers (tambouille) re-import before upgrading; the release notes say so.
- Untouched: the CHANGELOG, archived changes and old plans, which record
  history, and prose in the `docs/adr/trivoallan/` copies, which changes at
  the next import.
