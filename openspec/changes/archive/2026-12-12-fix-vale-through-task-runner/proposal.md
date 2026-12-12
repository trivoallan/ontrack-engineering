## Why

ADR-0031 asks CI to call the repository's tasks instead of tools. This repository runs Vale with `mise run lint`, and the ADR-0028 check, which looks for `vale` or `vale-action` in the workflows, fails it: `npx ontrack check` reports no workflow running Vale. Every consumer that follows ADR-0031 would hit the same failure once it imports 0.15.0.

## What Changes

- The ADR-0028 check follows one level of task: a workflow step `mise run <task>` whose task in `mise.toml` runs `vale`, or `npm|pnpm|yarn run <task>` whose `package.json` script starts with `vale`.
- ADR-0028's list of what the check fails on names the task. No key changes, so no revision.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-checks`: the ADR-0028 check accepts Vale run through a task.

## Impact

`checks/ontrack-engineering-check.ts`, its tests, `adr/ADR-0028-writing.md`. A task that only depends on a Vale task (`depends`) is not followed.
