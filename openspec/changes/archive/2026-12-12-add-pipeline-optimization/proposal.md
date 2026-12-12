---
summary: >-
  A new ADR-0030, Pipeline optimization, gives agents four forge-neutral guardrails for making CI faster: skip jobs, never the gated pipeline; cache by trust; timeouts; cancelled superseded runs.
---

## Why

An agent asked to make CI faster reaches for a `paths:` filter or a cache. A filter on a workflow behind a required check leaves a pull request waiting forever. A cache in a job that publishes opens the door to cache poisoning. The track knew both rules only in workflow comments (#271).

## What Changes

- ADR-0030 "Pipeline optimization": four rules stated for any forge, with their form on GitHub Actions and GitLab CI, and a how-to page, `docs/how-to/optimize-a-pipeline.md`. Keys `pipeline.timeout` (recommended `30`) and `pipeline.cache` (`untrusted-only` or `none`, recommended `untrusted-only`).
- A check. On GitHub it reads the workflows and, in GitHub Actions, the ruleset's required checks; outside it, a workflow filtered on paths makes it exit 78. On GitLab it reads `.gitlab-ci.yml`.
- This repository's workflows get `timeout-minutes` and `concurrency`.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-catalog`: ADR-0030 joins the catalog.
- `adr-checks`: an ADR-0030 check.

## Impact

`checks/ontrack-engineering-check.ts`, its tests, `adr/ADR-0030-pipeline-optimization.md`, `adr/.mdschema.yml`, `README.md`, `docs/how-to/optimize-a-pipeline.md`, `.github/workflows/`.
