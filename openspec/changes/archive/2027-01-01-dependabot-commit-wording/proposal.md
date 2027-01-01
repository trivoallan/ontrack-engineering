---
summary: >-
  The commit check no longer refuses the wording Dependabot gives its messages. It still lints their type and scope.
---

## Why

Dependabot can start its titles with a capital: `chore: Bump …`. Commitlint
refuses it, and the repository cannot fix it: `dependabot.yml` sets the
prefix, not the wording. In a repository that runs `ontrack check`, such a
pull request stays red
([an example](https://github.com/trivoallan/mademoisellejeanne/pull/6)).
An exception in the repository's own commitlint configuration changes
nothing, as the check writes its own.

## What Changes

- On a `dependabot/` branch, the ADR-0006 (commits) check turns off the
  case and length rules. The type and the scope are still linted.
- This holds only when an ADR in force rules Dependabot, as for the
  ADR-0009 (branching) exemption. Both checks now share that test.
- ADR-0006 moves to revision 3. No key changes.

Renovate is left out: no message of its own was seen to fail.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-checks`: which rules the ADR-0006 check applies on a Dependabot branch.

## Impact

`checks/ontrack-engineering-check.ts`, its tests and `adr/ADR-0006-commits.md`.
