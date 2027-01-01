# Domain docs

This repository has a single context. Where a skill names `CONTEXT.md`, read and write `docs/glossary.md`.

## Before exploring, read these

- **[`docs/glossary.md`](../glossary.md)**: the terms of this repository, as [ADR-0028, writing](../adr/trivoallan/ADR-0028-writing.md) rules.
- **`docs/adr/local/`**: the decisions this repository took for itself.
- **`docs/adr/trivoallan/`**: its rulings on the conventions of the track it imports.
- **`adr/`**: the conventions this track ships. Edit them here, never in the copies under `docs/adr/trivoallan/`.
- **`AGENTS.md`**: what the accepted ADRs ask, in short.

Read the ADRs that touch the area you work in, not all of them.

## Use the glossary's vocabulary

Name a concept with the glossary's term, in an issue, a test or a proposal. When a term is missing, propose an entry in a pull request. Never create a context file or a context map.

## Record a decision

Do not write an ADR from a skill's own template. Run `npx -p @trivoallan/ontrack ontrack decide` and follow its output. To rule on an ADR or supersede it, run `ontrack review` the same way.

## Flag ADR conflicts

When your output contradicts an ADR, say so and name it:

> _Contradicts ADR-0009 (branching), but worth reopening because…_
