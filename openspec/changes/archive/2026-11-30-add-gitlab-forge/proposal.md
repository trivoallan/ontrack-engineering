# Proposal

## Why

Issue served: trivoallan/ontrack-engineering#166

ADR-0011 assumes GitHub and tells a repository on another forge to rule
`rejected`. That loses the pipeline rules that hold on any forge, and leaves
ADR-0009, ADR-0014, ADR-0022 and ADR-0026 without an answer that fits. A
private repository on a self-managed GitLab Community Edition (CE) is the
real case: its coding agent acts with the maintainer's own credentials, and
nothing in the catalog tells it what it may merge.

Some checks also pass there without reading anything. In a GitLab pipeline,
the ADR-0009 check finds no branch name on a detached checkout and exits
`0`, and the ADR-0022 check says "not read outside CI" while it runs in CI.
A passing check that read nothing is worse than no check.

## What Changes

- **Honest checks, shipped first and on their own.** The ADR-0009 check
  reads GitLab's branch variables. The checks that skip the ruleset say
  "outside GitHub Actions", not "outside CI".
- ADR-0011 asks a new key, `forge.vendor` (`github` or `gitlab`), at
  `revision: 6`. An absent key reads as `github`, so no ruled repository
  breaks. `gitlab` means self-managed CE: the paid tiers are not covered.
- ADR-0011, ADR-0022 and ADR-0026 say what each value means on GitLab CE.
  CE cannot require an approval, so the merge is held by the agent's
  **role**. On GitLab, ADR-0026 recommends `own` with
  `review.by: maintainer`, where on GitHub it recommends `maintainer`.
  ADR-0022 goes to `revision: 4`, ADR-0026 to `revision: 2`.
- ADR-0014 accepts `gitlab-issues`, at `revision: 2`.
- ADR-0009 gets a check change only: no new revision.
- With `forge.vendor: gitlab`, a check whose row reads GitHub-only files
  (ADR-0012, ADR-0018, ADR-0021, ADR-0024) prints `not measured on GitLab,
  not checked` and does not fail.
- The catalog's rule against a `gitlab` enum value is lifted.

Not in this change: Premium and Ultimate, gitlab.com, reading GitLab's API,
`.gitlab-ci.yml` templates, a generic forge interface, and any claim of
GitLab support in the README. If no GitLab repository has imported the
catalog by 2026-12-30, `forge.vendor` is removed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adr-catalog`: ADR-0011 asks `forge.vendor`, ADR-0014 accepts
  `gitlab-issues`, and ADR-0011, ADR-0022 and ADR-0026 describe GitLab CE.
- `adr-checks`: the ADR-0009 check reads GitLab's branch variables, the
  ruleset message names GitHub Actions, and the ADR-0011, ADR-0022 and
  wiring checks follow `forge.vendor`.

## Impact

- `adr/ADR-0011`, `ADR-0014`, `ADR-0022`, `ADR-0026`, and
  `adr/.mdschema.yml`.
- `checks/ontrack-engineering-check.ts` and its tests.
- Inheritors on GitHub: `ontrack plan` reports four ADRs `revised`. None
  has to write a new key.
- Maintenance: ADR-0011, ADR-0022 and ADR-0026 now hold two forges to
  measure at each revision.
