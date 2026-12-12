---
summary: >-
  A new ADR-0030, Pipeline optimization, gives agents four guardrails for making CI faster: no paths filter on a required workflow, cache by trust, timeouts, and cancelled superseded runs.
---

## Why

An agent asked to make CI faster reaches for a `paths:` filter or a cache. A filter on a workflow behind a required check leaves a pull request waiting forever. A cache in a job that publishes opens the door to cache poisoning. The track knew both rules only in workflow comments (#271).

## What Changes

- ADR-0030 "Pipeline optimization": narrow jobs, not workflows; cache by trust; `timeout-minutes` on every job; a `concurrency` group that cancels superseded pull request runs. Keys `pipeline.timeout` (recommended `30`) and `pipeline.cache` (`untrusted-only` or `none`, recommended `untrusted-only`).
- A check that reads the committed workflows. In GitHub Actions it crosses `paths:` filters with the ruleset's required checks; outside it, or on GitLab, it exits 78.
- This repository's workflows get `timeout-minutes` and `concurrency`.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-catalog`: ADR-0030 joins the catalog.
- `adr-checks`: an ADR-0030 check.

## Impact

`checks/ontrack-engineering-check.ts`, its tests, `adr/ADR-0030-pipeline-optimization.md`, `adr/.mdschema.yml`, `README.md`, `.github/workflows/`.
