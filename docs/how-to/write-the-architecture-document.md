# Write the architecture document

A how-to for
[ADR-0010, architecture documentation](../../adr/ADR-0010-architecture-documentation.md),
with `document: arc42`.

ontrack-engineering ships no template for now. Create these twelve files in
`docs/architecture/arc42/`, and fill only those you have something to say in. A
section with nothing to say yet keeps its file, with one line saying so. An `.mdx` extension works too:

| File | arc42 section |
| --- | --- |
| `01-introduction-and-goals.md` | Introduction and Goals |
| `02-constraints.md` | Constraints |
| `03-context-and-scope.md` | Context and Scope |
| `04-solution-strategy.md` | Solution Strategy |
| `05-building-block-view.md` | Building Block View |
| `06-runtime-view.md` | Runtime View |
| `07-deployment-view.md` | Deployment View |
| `08-cross-cutting-concepts.md` | Cross-cutting Concepts |
| `09-architecture-decisions.md` | Architecture Decisions |
| `10-quality-requirements.md` | Quality Requirements |
| `11-risks-and-technical-debt.md` | Risks and Technical Debt |
| `12-glossary.md` | Glossary, a link to the glossary of [ADR-0028, writing](../../adr/ADR-0028-writing.md) when you rule it |

## Section 9 links to the ADRs

It points to `docs/adr/`, where the decisions live. Copying them would give two
places to keep in step.

## Where each diagram goes

| What it shows | Where it is written | Sections that use it |
| --- | --- | --- |
| structure: elements and their relationships | the LikeC4 model, in `.c4` or `.likec4` files of `docs/architecture/model/` | 3, 5 and 7, as views of the model |
| sequences, state machines, flows | a Mermaid code block, in the section file | mostly 6 and 8 |
