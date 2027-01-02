# From an idea to a pull request

This page says how work moves in this repository. The skills it names come from [mattpocock/skills](https://github.com/mattpocock/skills). The maintainer installs them on their own account, so this repository does not declare them. Without them, follow the same steps by hand.

| Step | Skill | What it leaves |
| --- | --- | --- |
| 1. Frame the idea | `/grill-with-docs` | Glossary entries, and ADRs where a decision needs one |
| 2. Split the work, past one session | `/to-spec`, then `/to-tickets` | GitHub issues |
| 3. Write the change | `openspec-propose` | `openspec/changes/<name>/` |
| 4. Build it | `/implement`, which runs `/tdd` | Code and tests |
| 5. Review it | `/code-review` | Findings in the session, no file |
| 6. Ship it | `openspec-archive-change` | A pull request, its change archived |

## Frame the idea

Start with `/grill-with-docs`, not with `openspec-explore`. [Domain docs](domain.md) says where terms and decisions go.

## Choose whether it needs an issue

- **The work fits in one session**: open no new issue. Its change names the issue it serves when one exists, and says `Issue served: none` otherwise.
- **The work is larger**: write issues, as [the issue tracker page](issue-tracker.md) rules. Each ticket then gets its own session, its own branch and its own pull request.

## Keep the request and the spec apart

An issue says what is wanted and why. OpenSpec says how this repository behaves. Never copy a spec into an issue.

[ADR-0016, changes](../adr/trivoallan/ADR-0016-changes.md) says when a change opens. When one does, write it before the code, in the pull request that ships it. When none does, go straight to step 4.

[Local ADR-0003, what a change holds](../adr/local/ADR-0003-the-issue-holds-the-request-and-the-change-its-specs.md) rules its content:

- **Its spec deltas.**
- **Its `tasks.md`.** It opens with the `Issue served:` line, then the choices the issue left open, one sentence each. Without an issue, it says instead why the change is made.

It has no proposal and no design. A durable decision gets an ADR, through `npx ontrack decide`, before the tasks.

## Build, review, ship

`/implement` knows neither OpenSpec nor this repository's pull request rules. Add what it leaves out:

1. Work on a branch named as [ADR-0009, branching](../adr/trivoallan/ADR-0009-branching.md) rules, never on `main`.
2. If this work opened a change and its last task is done, archive that change. A task that waits for the merge or a release keeps it open.
3. Run `/code-review` against `main`, the archived specs included, and fix what it finds.
4. Run `mise run check`, then open the pull request.

`AGENTS.md` says who merges.
