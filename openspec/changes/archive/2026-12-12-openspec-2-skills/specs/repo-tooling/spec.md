## MODIFIED Requirements

### Requirement: Vendored OpenSpec skills committed
The OpenSpec skills SHALL be tracked in project scope: one copy under `.agents/skills/openspec*/`, a link to each from `.claude/skills/`, and `skillsScope: project` in `openspec/config.yaml`. They SHALL be exactly what the OpenSpec CLI pinned in `package.json` generates. No file SHALL be tracked under `.claude/commands/opsx/`.

#### Scenario: Reproducible from the pinned CLI
- **WHEN** `npx --no-install openspec update` runs with the OpenSpec version `package.json` pins
- **THEN** `git status --porcelain .agents/ .claude/` prints nothing

#### Scenario: Present in a new worktree
- **WHEN** a new worktree is created from the default branch
- **THEN** `.claude/skills/openspec-propose/SKILL.md` resolves to `.agents/skills/openspec-propose/SKILL.md`
