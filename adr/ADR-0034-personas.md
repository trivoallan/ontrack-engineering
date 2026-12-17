---
adr: ADR-0034
slug: personas
title: Personas
summary: >-
  A project names the personas it serves in one file, at least one, so that
  each change has a person to be judged against. Recommended: docs/personas.md.
status: proposed
revision: 1
date:
authors: []
supersedes: []
check: npx --no-install ontrack-engineering-check ADR-0034
instructions:
  - "Before scoping a change, read the personas in `personas.file` and name the one it serves. When none fits, add the persona there first."
traits:
  personas:
    file:
    minimum:
---

# Personas

## Status

Proposed

## Context

ontrack frames a project: it asks for the decisions that make one
coherent. None of them asks who the project is for.

Without a named person, "the users" stay abstract. A change, a document or
a feature then has no one to be judged against, and a reviewer cannot ask
who it serves.

## Decision

**What ontrack-engineering fixes, whatever you rule:**

1. **The project names its personas in one file**, `personas.file`. Each
   persona is a `##` heading, and the file holds at least
   `personas.minimum` of them.
2. **A change names the persona it serves.** When none fits, the persona
   is added to the file first.
3. **What a persona holds is left to the project**: its jobs, its pains,
   an anti-persona.

**What ontrack-engineering recommends, and why.**

| Key | Recommended value | Reason |
| --- | --- | --- |
| `personas.file` | `docs/personas.md` | ADR-0008 already roots the documentation in `docs/`, where a reader looks first |
| `personas.minimum` | `1` | A project that names none has not started; more is the project's call |

Everything below disappears when you rule, from this sentence up to the
Consequences heading, which stays. To rule, follow the steps in
[ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md).

**The `check:` line stays.** Once this ADR is `accepted`, `ontrack check`
fails when the file is missing or holds fewer than `personas.minimum`
`##` headings. It counts headings, not the truth of what they say.

## Consequences

### Positive

- The audience is written down, and a reviewer can ask who a change serves.

### Negative

- The check fails until the file exists.
- A persona list can go stale without the check noticing.

### Neutral

- The check does not read which persona a change names. Review covers it.

## Alternatives Considered

### Personas inside the ADR

Traits hold short values. A persona is prose, and it changes more often
than a decision does.

### Targeting "the users" without naming them

It costs nothing, and gives no one to judge a decision against.
