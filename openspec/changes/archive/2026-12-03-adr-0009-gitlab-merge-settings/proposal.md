# Proposal

Issue served: trivoallan/ontrack-engineering#210, for a repository on GitLab.

## Why

The ADR-0009 check reads the merge settings on GitHub only. A repository on
GitLab (ADR-0011 `forge.vendor: gitlab`) has the same gap: its project
settings change in the interface, with no merge request.

## What Changes

- On GitLab, in GitLab CI, the ADR-0009 check reads the project through the
  API with `curl`, the token passed on stdin. `squash` wants
  `squash_option: always`; `merge-commit` wants `never` and
  `merge_method: merge`; `rebase` wants `never` and `ff`; with
  `github-flow`, `remove_source_branch_after_merge` is on.
- The job token cannot read these settings, so the check reads
  `GITLAB_TOKEN`, a project access token the project provides. Without it,
  or outside GitLab CI, the settings are not read and the check says so.
- Still revision 2 of ADR-0009: it has not shipped yet.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adr-checks`: the ADR-0009 check reads the merge settings on GitLab.
- `adr-catalog`: ADR-0009's how-to-rule block says how.

## Impact

- `checks/ontrack-engineering-check.ts`, its tests.
- `adr/ADR-0009-branching.md`.
