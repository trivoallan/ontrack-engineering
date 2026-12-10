## Why

When the `GH_TOKEN` a step gets cannot see the repository, the checks
that read forge settings print GitHub's answer:
`ADR-0009: gh api graphql failed, so the merge settings cannot be read:
gh: Could not resolve to a Repository with the name '<owner>/<repo>'.`
It reads as if the repository did not exist. A team whose step held a
GitHub App token with organization permissions only spent two CI runs
finding that the step needed `github.token` (#255).

## What Changes

- When `gh api graphql` answers `Could not resolve to a Repository`, or
  `gh api repos/<owner>/<name>` answers `HTTP 404`, the check says:
  `<ADR>: GH_TOKEN cannot read <owner>/<name>. Give this step GH_TOKEN:
  ${{ github.token }}; a GitHub App token needs this repository in its
  installation.`
- This covers every check that reads GitHub settings: ADR-0009, ADR-0018,
  and the ruleset part of ADR-0011, ADR-0022 and ADR-0024.
- Any other failure keeps GitHub's message. No ADR changes.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-checks`: what a forge-settings check says when its token cannot see the repository.

## Impact

`checks/ontrack-engineering-check.ts` and its tests. The exit code does
not change; only the message does.
