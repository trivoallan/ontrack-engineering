# Design

## Context

See proposal.md for the motivation. The facts that shape the approach:

- The how-to-rule block does two jobs. It holds the generic ruling steps,
  about 300 words repeated in each of the 27 conventions. Many
  requirements also require ADR-specific text in it, such as what the
  check reads or how to wire a tool. So only the generic part moves to
  ADR-0001.
- `adr/.mdschema.yml` recognizes a ruled ADR by the absence of the marker
  sentence. The marker therefore stays in every convention.
- ADR-0028's recommended `.vale.ini` sets `MinAlertLevel = error`. That
  setting would hide any rule at level `warning`.
- `instructions:` are copied into AGENTS.md, which an agent loads in every
  session. ADR-0027 holds four instructions today.

## Goals / Non-Goals

**Goals:**
- One measure of length, used by the catalog test and by the adopter's
  Vale rule: words, at 200 a minute.
- The check tells the adopter what to write, as ADR-0001 revision 5
  already does with its `git mv` line.

**Non-Goals:**
- A new command or generator.
- Measuring the readability of sentences. ADR-0028 already rejected that
  as unreliable.

## Decisions

**The reading-time key lives in ADR-0028, not in a new ADR.** ADR-0028
already covers what an agent writes and the media it writes in, and
already wires Vale in CI. A new ADR would be a 29th document to read,
for a single key.

**The budget is set by document type, not by path.** The values are
`adr`, `change` and `pull_request`. Where each type's files live follows
from other ADRs: `docs/adr/local/` from ADR-0001, `openspec/changes/`
from ADR-0016. The alternative was a map from path to minutes. It is more
flexible, but an adopter could then leave the imported ADRs in scope, and
nothing would tell them apart.

**The check prints the rule; no generator writes it.** A Vale `metric`
rule takes five lines, and its content depends on one number only. The
check already computes the expected bytes for the glossary styles. Here
it compares the tracked file with those bytes, and prints the file when
they differ. The alternative was to extend `ontrack-engineering-glossary`.
But that command takes a glossary path, and the budget does not depend on
the glossary (`glossary: none` with `adr: 3` is a valid ruling).

**Words, at 200 a minute.** Vale's `metric` rule exposes a `words`
count, and the catalog test counts words too. 200 rather than 230 because
the reader often reads English as a second language. The rate is a
constant: no key, since a second dial would only invite argument.

**A change is counted file by file, without its spec deltas.** Vale
checks one file at a time, so a total per change would need code outside
Vale. Spec deltas are contracts: their length follows the behaviour they
describe. The `openspec/changes/*/*.md` glob stops at one level, which
leaves out both `specs/` and `archive/`.

**The catalog test counts an ADR as it stands once ruled.** The
how-to-rule block is read once, at ruling, and deleted afterwards. The
Revisions list is read only at a revision. Neither is what an adopter
reads to understand the decision. Vale counts the whole file, and that is
fine for an adopter's own ADRs, which hold neither part.

**Normative content stays in the ADR.** The pages linked from ADR-0011
hold only how-to content and measurements. The stage table, the five
rules, what to ask before writing a deploy job and what that job prints
all stay. An agent that writes a workflow has to find them in the
adopter's repository, offline.

## Risks / Trade-offs

- **ADR-0011 may not fit 600 words while keeping every requirement.**
  Estimate: the decision takes 450 words, the stage table 150, and what to
  ask and print 80. → Compress first: tables, one line per alternative.
  If the count is still over, stop the task and report it. Do not move
  normative content out of the ADR to hit the number. The user then
  decides whether to raise the budget or split ADR-0011.
- **A Vale section may not enable a single rule without
  `BasedOnStyles`.** → Check it on a fixture before writing the check
  (task 2.1). Fallback: a `ReadingTime` style whose sections enable only
  the rule for their type.
- **Overlapping Vale sections.** `[*.{md,mdx}]` and
  `[docs/adr/local/*.md]` both match an ADR. → Check on the fixture that
  the glossary styles still apply to the ADRs and that the ADR rule does
  not apply elsewhere.
- **Tables count, so a table-heavy ADR uses its budget faster.** This is
  deliberate. A table is read too.
- **ADR-0001 grows by about 250 words** while every convention loses
  about 300. ADR-0001 is already over 3 minutes. Bringing it under the
  budget is left to a later change.

## Migration Plan

Adopters run `ontrack plan`, which reports ADR-0001 and ADR-0028
`revised`. ADR-0001 has nothing to rule on. ADR-0028 asks
`writing.reading_time`. Until that key is ruled, the ADR-0028 check fails
on the empty key, as it already does for any empty key. The conventions
an adopter has already ruled keep their frozen text, which still holds
the old steps. Nothing breaks: the steps only serve before ruling.
