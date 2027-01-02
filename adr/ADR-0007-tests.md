---
adr: ADR-0007
slug: tests
title: Tests
summary: >-
  Rule a minimum test coverage, enforced in CI. Recommended: 90 per cent,
  high enough that untested code stands out.
status: proposed
revision: 2
date:
authors: []
supersedes: []
domain: Code
requires: [ADR-0001, ADR-0004]
traits:
  tests:
    coverage_target:
---

# Tests

## Status

Proposed

## Context

While this key is empty, an agent adding code to this repository does not
know what coverage to hold. So it aims for none, and ships code tested
according to whatever seemed useful at the time. Once the value is written,
it knows what it must reach before opening its pull request.

ontrack-engineering already requires **test-driven development** and **three fixed
bounds** on what "coverage" means. What is left to you is the **number**. It
depends on what this repository does, and on what you are willing to defend
in review.

## Decision

**What ontrack-engineering recommends, and why.**

| Key | Recommended value | Reason |
| --- | --- | --- |
| `tests.coverage_target` | `90` | high enough that untested code stands out, and the three bounds below make it reachable without gaming it |

**The three bounds are not up for ruling**, and they are what makes the
number comparable from one repository to the next:

1. **unit tests only**: an integration harness does not count;
2. **hand-written code**: excluding tests, generated output and templates;
3. **line coverage**.

**This recommendation does not bind your repository.** A repository that
aims higher says so; a repository that aims lower says so too, and writes
why. What is not a value is a number nobody holds.

**The threshold applies to the main language**, the one
[ADR-0004, languages](ADR-0004-languages.md) declares. A repository with several
main languages rules one threshold per path. Each applies to the main language
of that path.

Everything below disappears when you rule, from this sentence up to the
Consequences heading, which stays. To rule, follow the steps in
[ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md).

## Consequences

### Positive

- An agent has a number to reach before it proposes a change, instead of
  testing at random.
- The bounds make the number mean the same thing in every repository that
  rules on this ADR.

### Negative

- Reaching 90 % on hand-written code takes real test-writing time,
  especially on code that touches I/O.
- A coverage number says nothing about the quality of the assertions;
  review still has to read the tests.

### Neutral

- The runner, the test command and the coverage tool are not declared here:
  they belong to the repository.

## Alternatives Considered

### A numeric threshold

The one you hold and can defend. Recommended, at `90`.

### `none`

For a language with no coverage tool, or a repository where the measure
would teach nothing. **It is a value**, and it is justified in this file
like any other.

## References

- Suggested skills: `test-driven-development` from `superpowers@superpowers-marketplace`.
- [ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md): how ontrack-engineering ADRs are ruled on.
- [ADR-0004, languages](ADR-0004-languages.md): the main language the threshold applies to.

**The key.**

| Key | What it holds | Allowed values |
| --- | --- | --- |
| `tests.coverage_target` | the coverage threshold of the main language, as a percentage, or [one per path](ADR-0001-record-architecture-decisions.md) (rule 10) | a number, or `none` |

**What this key does not cover:** no runner, test command, expected output
or coverage tool. ontrack-engineering does not carry them: it does not know what your
repository runs.

**An empty key is not a value**: this one is required, and `none` is a
value where empty is not. ADR-0001's check refuses an empty key. It does not
judge the number: review does.
The value is written in this file and nowhere else; whoever needs it links
here. See ADR-0001 for the check command.

**Revisions.** What changed in the convention at each revision, and what
a repository that already ruled must rule on again.

- Revision 2: `tests.coverage_target` takes one value, or one per path, and an empty key is now refused. No key changed: rule again only if your repository's parts differ.
