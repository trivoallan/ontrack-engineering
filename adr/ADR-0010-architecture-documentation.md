---
adr: ADR-0010
slug: architecture-documentation
title: Architecture documentation
summary: >-
  Rule how the architecture is documented. Recommended: arc42 in one file
  per section, a LikeC4 model, and Mermaid for the other diagrams.
status: proposed
revision: 2
date:
authors: []
supersedes: []
domain: Architecture
requires: [ADR-0001]
check: npx --no-install ontrack-engineering-check ADR-0010
traits:
  architecture:
    document:
    model:
    diagrams:
---

# Architecture documentation

## Status

Proposed

## Context

Unruled, an agent that needs the system as a whole rebuilds it from the code,
differently each time. When it changes the architecture, it does not know
whether a document should change too.

The code's pattern is a separate convention
([ADR-0003, architecture](ADR-0003-architecture.md)), ruled before the first module. A
document is worth writing once there is something to describe.

## Decision

**What ontrack-engineering recommends, and why.**

| Key | Recommended value | Reason |
| --- | --- | --- |
| `architecture.document` | `arc42` | its twelve sections give every architecture fact one fixed place, to read and to write. A missing section is visible as a missing file |
| `architecture.diagrams` | `mermaid` | GitHub renders it from a fenced code block, and the recommended site renders it in the browser. A diagram is text in the page, with no build step |
| `architecture.model` | `likec4` | one model in text files, several views generated from it, reviewed in a diff. An agent can read and change it, which it cannot do with an image |

**The document is a directory, `docs/architecture/arc42/`, with one file per
section**, so a pull request touches only the section it changes. The path does
not move with `docs.root`.
[Write the architecture document](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/write-the-architecture-document.md) names
the twelve files.

**The model lives in `docs/architecture/model/`**, as LikeC4 files. The sections
that show structure use its views: Context and Scope, Building Block View,
Deployment View.

**What the model does not show is drawn in `mermaid`**, in the section file:
sequences, state machines, flows. Never redraw an element the model holds: that
second source would drift.

**This document is not the user documentation of
[ADR-0008, documentation](ADR-0008-documentation.md).** It is written for whoever changes the
product, often an agent. Diátaxis and `docs.audience` do not apply to it. **Its audience, and that of the ADRs, is
the repository's visibility.**

**You may depart from this.** `elsewhere` is for an architecture that already
lives in a mature document: name its path in this ADR's body. `none` is
honest for a small repository.

Everything below disappears when you rule, from this sentence up to the
Consequences heading, which stays. To rule, follow the steps in
[ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md).

**The `check:` line stays.** Once this ADR is `accepted`, `ontrack check` looks
for the files your ruling implies, not for what they say. With `arc42`, it wants
all twelve files, `.md` or `.mdx`, and names each missing one. With `likec4`, it
wants at least one `.c4` or `.likec4` file. Any other value passes.

## Consequences

### Positive

- An agent finds the system's context, building blocks and deployment in
  one known file instead of rebuilding them from the code.
- Fixed section files make a gap visible: an empty Deployment View is a
  question someone has to answer.
- With LikeC4, a change to the architecture and to its diagrams lands in the
  same diff, and the views cannot disagree with each other.
- Every diagram is text, so an agent can read and change all of them.

### Negative

- The document has to be kept up to date by hand; nothing flags it when the
  code moves away from it.
- Without a shipped template, each repository creates the twelve files by
  hand.
- LikeC4 is one more tool and one more language to learn, and its views need
  a build step to be seen as images.
- Two diagram languages, LikeC4 for structure and Mermaid for behaviour, and
  a rule to keep them from overlapping that only review enforces.

### Neutral

- The pattern itself is asked by ADR-0003; this ADR only says where it is
  described.

## Alternatives Considered

### `arc42` in one directory, one file per section

`docs/architecture/arc42/`, twelve files. Recommended.

### `arc42` in a single file

One `arc42.md`. Simpler to start, but every change
touches the same file, and the file grows long enough that an agent reads
far more than it needs.

### `elsewhere`

The architecture already lives in another document. Keep it there and name
its path in this ADR.

### `none`

No architecture document. Honest for a small repository whose structure is
read from the code and ADR-0003.

### Diagrams drawn by hand

Images or drawing-tool files next to the document. No tool to learn, but an
agent cannot change them, review cannot diff them, and each view drifts from
the others on its own.

### PlantUML for diagrams outside the model

Richer sequence and state notation than Mermaid, but it needs a renderer.
GitHub does not display it from a code block. A documentation site needs a
plugin or a rendering server.

### Another architecture-as-code tool

Structurizr DSL or diagrams as code in Mermaid or PlantUML. Valid values
when named; ontrack-engineering recommends LikeC4 because one model feeds every view,
where diagram-by-diagram tools repeat each element in each picture.

## References

- Suggested skills: `arc42-section-01` to `arc42-section-12` and `arc42-review` from `arc42-toolkit@arc42-toolkit`.
- [arc42](https://arc42.org/overview): the twelve sections.
- [LikeC4](https://likec4.dev/): architecture as code, one model and generated views.
- [C4 model](https://c4model.com/): the context, container and component levels LikeC4 views draw.
- [Mermaid](https://mermaid.js.org/): diagrams as text, rendered by GitHub and in the browser by the documentation site.
- [ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md): how ontrack-engineering ADRs are ruled on.

**The keys.**

| Key | What it holds | Allowed values |
| --- | --- | --- |
| `architecture.document` | where this repository's architecture document lives | `arc42` (`docs/architecture/arc42/`, one file per section), `elsewhere`, `none` |
| `architecture.model` | what the architecture diagrams are made from | `likec4` (`docs/architecture/model/`), another named tool, or `none` |
| `architecture.diagrams` | the text format of diagrams the model does not cover | `mermaid`, `plantuml`, `none` |

**What the other values mean.**

- **`model`:** another architecture-as-code tool is a valid value when named.
  `none` means the diagrams, if any, are drawn by hand.
- **`diagrams`:** `plantuml` is the other text format. `none` means the section
  files hold no diagram outside the model's views.

**What this ADR takes from ADR-0008** is, possibly, the site that serves both
documents, and nothing else. Nor does it depend on ADR-0003: a repository can
rule on one without the other.

**The audience has no key**: whoever can read the repository reads this document
and the ADRs, so it is observed, not asked. A private repository can have
`public` user documentation. It keeps its architecture private only if its site
does not publish `docs/architecture/`: ADR-0008 shows how to exclude it.

**`architecture.model` is not checked against a list**: architecture-as-code
tools are not a closed set. The schema checks that you gave a value,
never that the value is right.

**All three keys are required**: an empty key is not a value. The value is
written in this file and nowhere else; whoever needs it links here. See
ADR-0001 for the check command.

**Revisions.** What changed in the convention at each revision, and what
a repository that already ruled must rule on again.

- Revision 2: arc42 and the model live at fixed paths under `docs/architecture/`, not under `docs.root`, and their audience is the repository's visibility. Keys and values are unchanged: if your arc42 sections sit under another `docs.root`, move them to `docs/architecture/arc42/`.
