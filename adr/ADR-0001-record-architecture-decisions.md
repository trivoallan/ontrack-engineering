---
adr: ADR-0001
slug: record-architecture-decisions
title: Record architecture decisions
summary: >-
  Keep decisions as ADRs in Nygard's format, with a frontmatter tools
  read. A ruled ADR freezes, and a check line verifies it in CI.
status: accepted
revision: 8
date: 2026-11-14
authors: [Tristan Rivoallan]
supersedes: []
domain: Decisions & docs
check: npx --no-install ontrack-engineering-check ADR-0001
instructions:
  - "When a trait holds paths instead of one value, follow the value of the longest path that contains the file you change, or `default` when none does. Without a `default`, nothing is decided there: ask."
traits:
  record-architecture-decisions:
    format: nygard
---

# Record architecture decisions

## Status

Accepted

> **This ADR is not a convention to rule on.** The other ontrack-engineering ADRs arrive with
> `status: proposed` and wait for your repository to rule on them. This one
> arrives `accepted`, because it describes the mechanics you will use to
> rule on the others. You can supersede it like any other ADR, with a new
> ADR that lists it in `supersedes:`. Until then, it is what says how ADRs
> are written and ruled on here.

## Context

A decision that lives only in a conversation is reopened every six months,
without the context that settled it. An agent that finds no written reason
treats a choice as an accident, and "fixes" it.

Copying another repository's rulings copies a context that is not yours. So
ontrack-engineering ships **conventions**, with the values it recommends and
why, and each repository rules on them.
[ontrack](https://github.com/trivoallan/ontrack) imports them.

## Decision

**1. The format is Nygard's**, in English: Status, Context, Decision,
Consequences, Alternatives Considered and References.

**2. The track's ADRs are named ADR-NNNN-slug.md**, without gaps. ontrack
imports them into `docs/adr/<namespace>/`. Your own live in `docs/adr/local/`,
numbered apart. The check refuses one placed directly in `docs/adr/`.

**3. The frontmatter is the machine source.** An ADR is superseded when
another lists it in `supersedes:`.

```yaml
adr: ADR-0006        # must match the file name
slug: commits        # must match the file name
title: Commits
summary: >-          # optional; ADR-0028 may require it
  Commit messages follow Conventional Commits, checked by commitlint.
status: accepted     # proposed as shipped; accepted or rejected once ruled
revision: 1          # written by ontrack-engineering: it dates the convention, not the file
date: 2026-11-14     # the day you ruled
authors: [Your Name] # the people who decided, no email addresses
supersedes: []       # the ADRs this one replaces
check: npx --no-install ontrack-engineering-check ADR-0006  # optional, see rule 8
traits: {...}        # the machine-readable part of the ruling
```

**4. The body freezes once ruled.** Reopening the decision takes a new ADR.
Only three things still change: the status, the check line, and a moved path.

**5. An ADR proposes a convention; the ruling is yours.** It arrives
`proposed`, its **traits** empty: keys the track ships, whose values are yours.
`rejected` is a full ruling. It removes the traits
and says what stands in for the decision. The five steps are under "To rule",
after the References.

**6. `revision` dates the convention.** It goes up by one when, and only when, a
trait is added, removed or renamed, or an allowed or recommended value
changes. The Revisions list says what to rule on again. Wording, skills,
check lines and scripts never raise it.

**7. `mdschema` refuses a half-ruled ADR.** This ADR's check runs the track's
schema on every ruled copy. You install nothing.

**8. A `check:` line says when your work departs from a decision.**
`ontrack check` runs it once the ADR is `accepted`. Its scripts follow the
track's package version, not `revision`. When the track adds, changes or
removes a line, `ontrack plan` shows it and `ontrack apply` updates your ruled
copy. Read it first: it runs the track's code in your repository.

**9. If a convention is wrong for you,** write your own ADR in
`docs/adr/local/`. Cite the track's, and how you depart.

**10. A few keys take one value per path**, for a repository whose parts
differ. Their table of keys says so. The longest path that holds a file
applies, then `default`. Without a `default`, nothing is decided there.

```yaml
traits:
  architecture:
    pattern:
      backend/: hexagonal
      frontend/: layered
```

## Consequences

### Positive

- A decision is found with its context and its cost, by people and by
  agents, in the repository it applies to.
- A repository starts from a reasoned recommendation instead of a blank
  page, and rules on it in one commit.
- The supersession graph and the open conventions (`status: proposed`) can be
  computed from the frontmatter.
- `ontrack plan` reports a convention as `revised` only when it moved.
- An ADR that carries a `check:` line is checked by `ontrack check`, so a
  departure from it fails before review instead of in it.

### Negative

- Three practices, one of them tooled: `mdschema` checks a ruled ADR when
  `ontrack check` runs. If nothing runs `ontrack check`, in a pull request or
  elsewhere, nothing looks at your ADRs.
- A convention as this package ships it fails the schema on purpose, so
  ontrack-engineering's own conventions are checked by review only.

### Neutral

- The sections are Nygard's rather than MADR's: the same content under
  fewer headings.

## Alternatives Considered

### Hand-written ADRs with no tooling

Nothing to install. But nothing machine-readable either: rebuilding the
supersession history or finding the open conventions means parsing free text,
and a half-filled ADR goes unnoticed.

### MADR

A richer section set (Considered Options, Decision Drivers, Pros and Cons).
Rejected so that ontrack-engineering ADRs follow the `/pm-skills:develop-adr`
template they are written with; the Nygard sections carry the same content
under fewer headings.

### Shipping rulings instead of conventions

ontrack-engineering could ship its own rulings as `accepted` ADRs. Simpler to write,
but the consuming repository would have nothing to decide, and the reasons
would describe ontrack-engineering's context instead of its own.

## References

- Suggested skills: `develop-adr` from `pm-skills@product-on-purpose`, to write a ontrack-engineering ADR or your own.
- Michael Nygard, [Documenting Architecture Decisions](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) (2011).
- [ontrack](https://github.com/trivoallan/ontrack): imports these ADRs and reports `new`, `revised` and `removed` ones.
- [mdschema](https://github.com/jackchuka/mdschema): the checker behind `.mdschema.yml`.
- [`ontrack check`](https://github.com/trivoallan/ontrack#ontrack-check-output-contract): runs the `check:` line of each decided ADR.

**To rule: five steps, in one commit.** Read them all first: the last one
deletes the block that sends you here. The Alternatives were weighed without
knowing your context. Weigh them against yours: that is what makes a decision
different from an accepted default.

1. **Write the value of each key** under `traits:`, or, to rule `rejected`,
   **remove the whole `traits:` block**. Leave `revision:` alone.
2. **Change `status:`** to `accepted` or `rejected`.
3. **Fill `date:`** (`YYYY-MM-DD`, the day you rule) **and `authors:`**,
   the names of the people who decided, without email addresses.
4. **Rewrite the Consequences** for your ruling: what it makes easier,
   and what it costs.
5. **Last, delete the how-to-rule block**, up to the Consequences heading,
   which stays. In its place, write the reason for each departure from the
   recommendation, or one line saying you adopt it as is.
   From the Consequences heading to the end of the file, delete nothing.
   What follows the References stays too: the table of keys, what the check
   sees, the paragraph on `rejected` and the Revisions list.

Step 1 is the one people forget: a decision written only in prose leaves
an agent guessing. The frontmatter is the part an agent reads without
interpreting it. Once filled, it looks like this:

```yaml
---
adr: ADR-0006
slug: commits
title: Commits
status: accepted
revision: 2
date: 2026-11-15
authors: [Your Name]
supersedes: []
check: npx --no-install ontrack-engineering-check ADR-0006
traits:
  commits:
    scopes: [api, web]
    tool: commitlint
---
```

**More on the rules.**

- **Rule 1.** The sections keep that order. Consequences holds Positive,
  Negative and Neutral. ontrack-engineering writes its ADRs with the `develop-adr` skill, and uses its template.
- **Rule 2.** ontrack-engineering numbers its ADRs without gaps. ontrack names your own ADRs `local/<name>`. The check prints the
  `git mv` that moves a misplaced file.
- **Rule 3.** The reverse edge, "superseded by", is computed, not written. Storing it
  twice would give two places to keep in step.
- **Rule 4.** A `check:` line says how the decision is checked, not what it
  is. The paths that follow a move are the links, the superseded ADRs and
  those of rule 10. A renamed namespace is one such move. Otherwise it would
  break the links, and bring superseded ADRs back in force. A superseded ADR
  stays in the directory, a log of decisions. This freeze is about your
  ruling. ontrack-engineering changes the ADRs it ships, this one included, only
  through `revision`, and writes no superseding ADR for it.
- **Rule 5.** Staying proposed is a state, not an oversight. Until you rule,
  edit the ADR freely. The prose
  explains; a trait is read without interpretation. A marker sentence opens
  each ADR's how-to-rule block. The schema recognises it, so it is not quoted
  here. A copy imported before this wording says "question" for
  "convention".
- **Rule 6.** A `Suggested skills` line names the skills that help carry out a
  decision ([ADR-0017, agent tooling](ADR-0017-agent-tooling.md)). It is
  advice.
- **Rule 7.** `.mdschema.yml` asks for a decided status, a date, no empty
  trait, rule 1's sections, and no how-to-rule block. The check names the file
  and the key.
- **Rule 8.** The track's lines call `npx --no-install ontrack-engineering-check <ADR
  number>`, from your repository's root, and fetch nothing from a registry.
  The script reads the traits you ruled, so one line fits any ruling. Updating
  the package can change what a check does, and ontrack does not report it.
  For a line, `ontrack plan` reports the ADR `check`, with the old and the new
  one. Then `ontrack apply` reports it `synced`.
- **Rule 9.** It depends on no network: the record lives where the decision
  applies.
- **Rule 10.** A path is a directory from the root, and ends with `/`. The
  check refuses an empty or unknown value, and a path with no tracked file.

**Revisions.** What changed in the convention at each revision, and what
a repository that already ruled must rule on again.

- Revision 2: rule 4's freeze applies to a repository's ruling, and ontrack-engineering changes the ADRs it ships only through `revision`; a `Suggested skills` line changes no revision. No key changed: nothing to rule on again.
- Revision 3: rule 8 describes `check:` lines, and rule 4 lets a ruled ADR receive one. Rule 6 says a `check:` line and its scripts change no revision. No key changed: nothing to rule on again.
- Revision 4: rule 7 runs the schema through this ADR's `check:` line, which refuses a half-ruled ADR. It replaces a command typed by hand after copying `.mdschema.yml`. No key changed: nothing to rule on again.
- Revision 5: rule 2 puts the repository's own ADRs in `docs/adr/local/`, and this ADR's check fails on an ADR file directly in `docs/adr/`. No key changed: move any `docs/adr/ADR-*.md` into `docs/adr/local/` with the `git mv` the check prints, and fix the links to those files in the same commit.
- Revision 6: rule 2 names the import folder after the namespace your repository chose. Rule 4 lets a ruled ADR's references to other files follow a move, so a renamed namespace keeps its links and its supersessions. No key changed: nothing to rule on again.
- Revision 7: rule 5 holds the steps to rule on a convention, the example of a filled frontmatter and the note on its Alternatives. Each convention used to repeat them. No key changed: nothing to rule on again.
- Revision 8: rule 10 lets a few keys take one value per path: `architecture.pattern`, `languages.main.name`, `validation.boundary`, `tests.coverage_target` and `delivery.target`. No key changed: rule those again only if your repository's parts differ.
