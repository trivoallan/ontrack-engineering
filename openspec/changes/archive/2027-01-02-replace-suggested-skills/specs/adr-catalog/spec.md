## ADDED Requirements

### Requirement: ADR-0017 says what a suggested skill binds an agent to
ADR-0017 (agent tooling) SHALL hold two instructions, whatever `agent.hosts` holds:
- an agent neither installs nor invokes a skill that a `Suggested skills` line names unless the repository's committed settings or skills directories enable it;
- a local ADR that replaces or ignores a suggested skill prevails over the line.

Its `revision` SHALL NOT change for them, and its check SHALL NOT look for them.

#### Scenario: Suggested skill not enabled
- **WHEN** a repository has accepted ADR-0017 and an agent reads a `Suggested skills` line naming a skill the repository does not enable
- **THEN** `AGENTS.md` tells it neither to install nor to invoke that skill

#### Scenario: Skill replaced by a local ADR
- **WHEN** a local ADR's instruction names another skill than the one ADR-0006 suggests, and `ontrack apply` runs
- **THEN** `AGENTS.md` holds that instruction, and ADR-0017's, which says that the local ADR prevails

### Requirement: ADR-0017 shows how to replace a suggested skill
ADR-0017's Decision SHALL say how a repository enables a skill, and that a
local ADR, not an edited line, replaces or ignores a suggested one. It SHALL
link `docs/how-to/replace-a-suggested-skill.md` on the ontrack-engineering
repository.

#### Scenario: How-to page
- **WHEN** a maintainer reads the page
- **THEN** it shows a local ADR that replaces one skill and ignores another ADR's, and `npx ontrack decide`, the command that starts it
