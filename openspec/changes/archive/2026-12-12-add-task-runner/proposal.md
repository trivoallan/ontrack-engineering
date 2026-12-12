---
summary: >-
  A new ADR-0031, Task runner, makes one runner the entry point for a repository's commands, with five task names: setup, test, lint, build, check. Recommended: mise. This repository adopts it.
---

## Why

Nothing tells an agent which command tests, lints or builds a repository, and the workstation, the CI and an agent session can run different commands for the same job. ADR-0025 pins the tools; nothing names the commands that call them (#287).

## What Changes

- ADR-0031 "Task runner": five task names every repository answers (`setup`, `test`, `lint`, `build`, `check`), a no-op with a description where a task has nothing to do, tasks that delegate to the package scripts, and CI steps that call the tasks. Key `tasks.runner` (`mise`, `just`, `make`, `scripts`, `none`), recommended `mise`.
- A check that lists the tasks from the ruled runner and fails when one of the five is missing, or, with mise, has no description.
- This repository's `mise.toml` gets the five tasks, plus `check:commits` and `check:adrs`, and the `ci` workflow calls them.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-catalog`: ADR-0031 joins the catalog.
- `adr-checks`: an ADR-0031 check.
- `ci`: the pull request pipeline calls the mise tasks.

## Impact

`checks/ontrack-engineering-check.ts`, its tests, `adr/ADR-0031-task-runner.md`, `adr/.mdschema.yml`, `README.md`, `mise.toml`, `.github/workflows/ci.yml`.
