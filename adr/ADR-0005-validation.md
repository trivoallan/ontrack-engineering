---
adr: ADR-0005
slug: validation
title: Validation
summary: >-
  Validate every input at the boundary against a schema. Recommended:
  pydantic or zod at run time, and JSON Schema for data files.
status: proposed
revision: 2
date:
authors: []
supersedes: []
domain: Code
requires: [ADR-0001]
traits:
  validation:
    boundary:
    data_files:
---

# Validation

## Status

Proposed

## Context

Unruled, an agent writing an entry point does not know what to describe the
shape of incoming data with. It writes a hand-made check, different at every
boundary. Or it writes none, and lets a missing field become a default nobody
wanted.

**A boundary is any point where data enters without the running code having
produced it**:

- a request body, a configuration file, a queue message;
- an environment variable, a command-line argument;
- a row read from a database, which an older version of the code may have
  written;
- a semi-structured column (`jsonb`, a blob), even inside a validated row.

**Not concerned:** internal structures that your own code produces and consumes.
The language already checks them.

## Decision

**What ontrack-engineering fixes:** data is validated at every boundary. What is
yours to decide is the **mechanism**. A repository that can use none of the
recommended ones names another and says why: a performance-critical path, a
zero-dependency constraint. It departs from the means, never from the
requirement.

**What ontrack-engineering recommends, and why.**

| Key | Recommended value | Reason |
| --- | --- | --- |
| `validation.boundary` | *depends on your language*: `pydantic` (Python), `zod` (TypeScript) | each validates at run time, derives the type from the schema so there is one source, and exports a JSON Schema |
| `validation.data_files` | `json-schema` | the one format editors already consume, and YAML and TOML map onto it. One schema serves the file, the editor, the review and the agent |

**The two keys give two guarantees, and neither replaces the other.** `boundary`
validates when the program reads the data, even a file edited later.
`data_files` validates when the file is written, in the editor and in review. A
repository that holds data files needs both.

**Where a model also reads the file, the model is authoritative.** The schema is
derived from it, or aligned by hand in the same pull request.

**For a language not listed here**, set an option aside, in order, if it:

1. **describes without validating** at run time;
2. validates **by hand**, field by field, so an added field is an uncovered
   field;
3. exposes **no exportable schema**;
4. or, all else equal, has the narrowest ecosystem.

For Go, `go-playground/validator` passes this grid.

**The value is the name the library is installed under**, with no version.

Everything below disappears when you rule, from this sentence up to the
Consequences heading, which stays. To rule, follow the steps in
[ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md).

## Consequences

### Positive

- Every entry point validates with the same mechanism, and an added field is
  validated by adding it to the model.
- A data file's error shows in the editor of whoever makes it, before
  review.

### Negative

- One more runtime dependency for `boundary`.
- A schema attached to nothing guards nothing: each data file has to be
  linked to its schema, which is a step people forget.

### Neutral

- Internal structures stay unvalidated on purpose; the language checks them.

## Alternatives Considered

### A declared schema, validated automatically

The shape is written once, and validation follows from it. Recommended.

### A hand-written check at each boundary

No new dependency, and coverage that depends on everyone's discipline,
boundary by boundary, field by field.

### Nothing

Trust what comes in. Tenable only for a repository with no boundary; rule
`rejected` then, not an empty key.

## References

- [ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md): how ontrack-engineering ADRs are ruled on.
- [ADR-0004, languages](ADR-0004-languages.md): the main language, which picks the `boundary` library.

**The keys.**

| Key | What it holds | Allowed values |
| --- | --- | --- |
| `validation.boundary` | what describes and validates data **when the program reads it**, or [one per path](ADR-0001-record-architecture-decisions.md) (rule 10) | a library name such as `pydantic` or `zod`, or `none` (see below) |
| `validation.data_files` | what validates a data file **statically**, without running the program that reads it | `json-schema`, another named mechanism, or `none` |

**Why declare rather than check by hand.** Three reasons, in the order they
bite:

1. **A hand-written check is opt-in, and its coverage decays on its own.** Adding
   a field adds an unvalidated field, silently. The argument holds fully for
   `boundary`, where the model *is* the type. It holds only half for
   `data_files`, where a key can still be added without the schema. But the
   omission **shows**, because the schema sits next to the file.
2. **A schema can be read without running anything.** A check buried in a
   function only says what it accepts to someone who reads and runs it.
3. **A schema is a machine-readable contract.** An agent that must produce
   conforming data reads it. Without one it guesses from an example, and **an
   example never says what is required**.

**`json-schema` does not contradict `pydantic` or `zod`.** JSON Schemas written
*to type code* would give two sources that drift, hence a type-first library at
the boundary. A data file read by no type has no second source to drift from.

**No version in the value.** The version lives in your dependency file. Copied
here, it would go stale with nothing to say so.

**`boundary: none` exists, and does not mean "we do not validate".** It
means this repository **reads no data at run time**. It holds files, and
nothing runs to consume them. A configuration, schema or text repository is
one, and it still needs `data_files`. A repository that runs code and
chooses not to validate does not write `none`: it is not compliant, and
review has to say so.

**The schema must be attached to the file, or it guards nothing.** Attach
it with `$schema` in the file when the encoding allows it, or else through
the naming convention of the tool you use.

**The model lives next to the boundary it guards**, not in a shared types
module: the entry point decides what it accepts.

**Neither key is checked against a list.** Validation libraries are not a
closed set, and freezing one would refuse the departure this file allows.
The schema checks that you gave a value, never that the value is right.

**`rejected` means this repository has no data boundary at all**, which is
rare but real. It is not the same as "we validate by hand": that is a value,
and it is written.

**Both keys are required**: an empty key is not a value. The value is
written in this file and nowhere else; whoever needs it links here. See
ADR-0001 for the check command.

**Revisions.** What changed in the convention at each revision, and what
a repository that already ruled must rule on again.

- Revision 2: `validation.boundary` takes one value, or one per path. No key changed: rule again only if your repository's parts differ.
