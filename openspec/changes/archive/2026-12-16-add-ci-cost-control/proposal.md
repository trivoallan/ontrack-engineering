---
summary: >-
  A new ADR-0032, CI cost control, stops one merge from turning into dozens of billed CI runs: release and draft pull requests skip heavy jobs, bots group weekly, quick controls share one cheap job. A public repository rules it off.
---

## Why

Three private repositories consuming this track ran out of GitHub Actions credits the day they adopted it (#300, frugality). The pipeline was not too heavy: each merge was amplified by the default branch's CI, the release pull request and dependency bot rebases, and per-job minute rounding.

## What Changes

- ADR-0032 "CI cost control", whose rules apply only when `pipeline.budget.amount` is not `none`. Keys `pipeline.budget.amount` and `pipeline.budget.on_exhaustion` (recommended `cap`).
- A check that reads the dependency bots' configuration and the heavy pull request jobs of GitHub Actions workflows.
- A how-to, `docs/how-to/curb-ci-spend.md`, with the examples per forge.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-catalog`: ADR-0032 joins the catalog.
- `adr-checks`: an ADR-0032 check.

## Impact

`adr/ADR-0032-ci-cost-control.md`, `adr/.mdschema.yml`, `checks/ontrack-engineering-check.ts`, its tests, `docs/how-to/curb-ci-spend.md`, `README.md`.
