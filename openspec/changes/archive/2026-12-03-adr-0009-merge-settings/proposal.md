# Proposal

Issue served: trivoallan/ontrack-engineering#210 (its first step: check
drift, do not apply).

## Why

ADR-0009 rules `branching.merge`, but the merge methods a repository allows
live in the forge's settings, which anyone with admin rights changes in the
interface, with no pull request. A repository can rule `squash` and still
allow all three methods: the ruling is written, nothing carries it.

## What Changes

- The ADR-0009 check also reads the repository's merge settings, in GitHub
  Actions only, as the ADR-0022 check reads the ruleset: the method that
  `branching.merge` names is the only one allowed, and with `github-flow`
  merged branches are deleted. It reads them through `gh api graphql`, which
  the job's read-only token can do on every plan. The branch-name part and
  the settings part both run, so one run shows every problem.
- Outside GitHub Actions, and on GitLab (ADR-0011 `forge.vendor: gitlab`),
  the settings are not read, and the check says so.
- ADR-0009 moves to revision 2: the keys are unchanged, but a repository
  whose settings drift now fails, and its CI step needs `GH_TOKEN`.
- This repository's CI step gives the check `GH_TOKEN`.

Not in this change: applying settings (safe-settings, Terraform), and
checking who holds admin on the repository. Both are left on the issue.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adr-checks`: the ADR-0009 check reads the merge settings.
- `adr-catalog`: ADR-0009's how-to-rule block says what is read, and where.

## Impact

- `checks/ontrack-engineering-check.ts`, its tests.
- `adr/ADR-0009-branching.md` (revision 2).
- `.github/workflows/ci.yml` (one `env:`).
