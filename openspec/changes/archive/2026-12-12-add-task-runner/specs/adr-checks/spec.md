## ADDED Requirements

### Requirement: ADR-0031 task runner check
`ontrack-engineering-check ADR-0031` SHALL list the repository's tasks from the runner `tasks.runner` names, and fail when one of `setup`, `test`, `lint`, `build` and `check` is missing. With `mise` it SHALL read `mise tasks ls --json`, leave out global tasks, fail when a task of the five has no description, and fail when mise is not installed or cannot list the tasks. With `just` it SHALL read `just --summary`, and exit 78 when just is not installed. With `make` it SHALL read the targets of the committed `GNUmakefile`, `makefile` or `Makefile`, and fail when none is committed. With `scripts` it SHALL read the `scripts` of the committed `package.json`, and exit 78 when none is committed. With `none` it SHALL pass.

#### Scenario: Missing task
- **WHEN** `tasks.runner` is `mise` and `mise.toml` has no `build` task
- **THEN** the check exits non-zero and names `build`

#### Scenario: No-op without a reason
- **WHEN** `tasks.runner` is `mise` and the `build` task has no description
- **THEN** the check exits non-zero and names `build`

#### Scenario: Runner not installed
- **WHEN** `tasks.runner` is `just` and just is not on the PATH
- **THEN** the check exits 78
