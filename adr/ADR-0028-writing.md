---
adr: ADR-0028
slug: writing
title: Writing
summary: >-
  Agents write the glossary's terms, in short sentences, with the answer
  first. Vale checks the glossary and the sentence length.
status: proposed
revision: 7
date:
authors: []
supersedes: []
domain: Decisions & docs
requires: [ADR-0001, ADR-0002]
check: npx --no-install ontrack-engineering-check ADR-0028
instructions:
  - "Write the glossary's term at `writing.glossary`, never a form from the `avoid <language>` column of the language you write. For a term it lacks, follow `writing.loanwords`, and propose an entry in a pull request."
  - "Put one idea in each sentence, within `writing.sentence_length` words for its language. List three or more parallel items or steps. Keep the reasoning in prose."
traits:
  writing:
    glossary:
    loanwords:
    sentence_length:
      english:
      french:
    summary:
      adr:
      change:
      track:
---

# Writing

## Status

Proposed

## Context

Unruled, an agent **picks its own words**. In French, it translates terms the
team says in English: a merge request becomes a « requête de fusion », a
fork a « bifurcation ». The reader stops on each one.

Nor does anything limit a **sentence**. An agent chains clauses
with semicolons: a list in disguise. A reader of English as a second language
loses the thread.

## Decision

**What ontrack-engineering fixes, whatever you rule:**

1. **An agent writes the glossary's term**, never a form from the `avoid`
   column of the language it writes in. That holds in documentation, code
   comments, commit messages and pull requests.
2. **An agent may propose an entry** for a term the glossary lacks, in a pull
   request. A person accepts it.
3. **[Vale](https://vale.sh/) checks the glossary in CI, and blocks.** Its
   rules are generated from the glossary, one style per language, never
   written by hand. They check French typography too.
4. **One idea per sentence.** Three or more parallel items, or a sequence of
   steps, make a list. The reasoning stays in prose: bullets lose the
   "because".
5. **The answer comes first.** An ADR and a change proposal open on a
   `summary:` in their frontmatter. Its first sentence states the decision or
   the change. A second, optional, gives the main reason.

**What ontrack-engineering recommends, and why.**

| Key | Recommended value | Reason |
| --- | --- | --- |
| `writing.glossary` | `docs/glossary.md` | beside the documentation |
| `writing.loanwords` | `keep` | the team already says the English term. The cost: a reader may not know it, so the `definition` column explains it |
| `writing.sentence_length.english` | `25` | GOV.UK's limit |
| `writing.sentence_length.french` | `25` | the limit of *Rédiger… simplement*, the French and Québec guide |
| `writing.summary.adr` | `40` | two sentences, for each of your own ADRs |
| `writing.summary.change` | `40` | whoever approves a change reads its `proposal.md` first |
| `writing.summary.track` | empty: the value of `adr` | each ADR of a track you publish |

[ADR-0029, reading load](ADR-0029-reading-load.md) rules how long a document
may be. How to apply this one:
[start a glossary](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/start-a-glossary.md),
then
[wire Vale](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/check-prose-with-vale.md).

Everything below disappears when you rule, from this sentence up to the
Consequences heading, which stays. To rule, follow the steps in
[ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md).

Wire Vale in the same pull request.

**The `check:` line stays.** Once this ADR is `accepted`, `ontrack check`
verifies the glossary, its styles and the summaries. It prints what to
write. "What the check reads" lists it, after the References.

## Consequences

### Positive

- An agent knows which word to write, and a wrong one fails the pull
  request instead of reaching a reader.
- The team's vocabulary is written down once, and a newcomer reads it.

### Negative

- The glossary is one more file to keep up, and the rule has to be
  generated again after each edit.
- An `avoid` form that is right in some sentence blocks it: rephrase, or
  narrow the form.

### Neutral

- Left to the agent and the reviewer: pull request bodies, and commit
  messages without the optional hook. So is sentence style beyond length
  and the listed calques.

## Alternatives Considered

### The Vale rule as the glossary

No generator: the team edits the substitution file. It holds no
definition and no language column, and it is YAML a newcomer does not read
as a glossary.

### A check on sentence style

Readability scores and lists of banned phrases exist. None is reliable
enough to block a pull request without blocking good sentences too. Left
to skills. Sentence length is the exception: reliable enough to warn.

### A Y-statement, or the first paragraph of Decision, as the summary

A Y-statement (Zdun et al.) holds the context, the decision, the quality
gained and the cost in one sentence. It is complete, but long, against the
sentence length. The first paragraph of Decision needs no new field, but a
check has to guess where it ends. A field is read by a tool too: `ontrack
plan` may show it.

### Translate every term (`loanwords: translate`)

One language throughout, which some organisations require of their
documentation. The translations are words the team does not say, and a
translated term can name two things (« validation »). A legitimate value
where a language policy applies.

### Keys added to ADR-0002

ADR-0002 rules languages, by medium. A new revision there would ask every
repository to rule again, for a list most English-only repositories do not
need.

## References

- Original to ontrack-engineering.
- [ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md): how ontrack-engineering ADRs are ruled on.
- [ADR-0002, localization](ADR-0002-localization.md): the languages, which name the glossary's columns.
- [ADR-0008, documentation](ADR-0008-documentation.md): the documentation, and its prose style.
- [ADR-0010, architecture documentation](ADR-0010-architecture-documentation.md): arc42's section 12.
- Vale: [substitution rules](https://docs.vale.sh/checks/substitution), [`.vale.ini`](https://docs.vale.sh/topics/.vale.ini), [vale-action](https://github.com/vale-cli/vale-action).
- [GitLab's French translation](https://gitlab.com/gitlab-org/gitlab/-/blob/master/locale/fr/gitlab.po), source of the starting forge terms' `avoid french` forms.
- [LanguageTool's French style rules](https://github.com/languagetool-org/languagetool/blob/master/languagetool-language-modules/fr/src/main/resources/org/languagetool/rules/fr/style.xml), category `CAT_CALQUES`, and [Grammalecte](https://grammalecte.net/) (`code legacy`): sources of the starting calques. Cited, not copied.
- [BLUF](https://en.wikipedia.org/wiki/BLUF_(communication)), and Minto's Pyramid Principle: the conclusion first, the arguments after.
- [GOV.UK, "Sentence length: why 25 words is our limit"](https://insidegovuk.blog.gov.uk/2014/08/04/sentence-length-why-25-words-is-our-limit/), and [*Rédiger… simplement*](https://publications.europa.eu/resource/cellar/725b7eb0-d92e-11e5-8fea-01aa75ed71a1.0020.03/DOC_1) (France–Québec, 2006), section 4.3: sources of the 25-word thresholds. Vale's [`occurrence` rule](https://docs.vale.sh/checks/occurrence) counts them.
- Read on 2026-12-02; the sentence-length sources on 2026-12-11.
- Suggested skills: `write-for-humans` from `docs-hygiene@melodic-software`; `tighten-your-output` and `mind-your-maxims` from `discipline@melodic-software`, for sentence style.

**The keys.**

| Key | What it holds | Allowed values |
| --- | --- | --- |
| `writing.glossary` | where the glossary lives | a relative path, or `none` |
| `writing.loanwords` | what an agent does with an English term the glossary lacks | `keep` or `translate` |
| `writing.sentence_length` | the most words in a sentence, under one key per language (`english`, `french`) | a positive whole number, or `none` |
| `writing.summary` | the most words in a `summary:`, under `adr`, `change` and `track` | a positive whole number, or `none`; `track` may be empty, which means the value of `adr` |

**How the values read.**

- **The glossary** is one Markdown table. It has one column per language the
  repository writes in, named as ADR-0002 names it. An `avoid <language>`
  column lists the forms to replace, and a `definition` column is optional.
- **With arc42** ([ADR-0010, architecture documentation](ADR-0010-architecture-documentation.md)),
  its `12-glossary.md` links to this glossary and holds no entry of its own.
- **Sentence length** is `none` for a language the repository does not write.
  A word is counted as in ADR-0029: « l'agent » is one. A list item, a
  heading and a table cell are each a sentence. Code spans do not count. The
  rule warns. A later revision blocks, once the thresholds are calibrated on
  real repositories.
- **The summary** is a YAML string. A ruled ADR is frozen, so it may keep
  none; a proposed one must have one.

**What the check reads.** With `writing.glossary` set to a path, it fails
when:

- the glossary is not tracked, holds no table, or has no language column;
- it has a plain `avoid` column, or an `avoid <language>` column whose
  language has none;
- it lists a form twice for one language, or a form another row uses there;
- it lists forms on a row with no term in that language;
- a generated style is missing, differs from what the generator writes, or is
  one it does not write;
- `.vale.ini` is not tracked, or does not name the style of ADR-0002's
  documentation language, or the glossary lacks that language. Without that
  ruling, any generated style will do;
- no workflow runs Vale so that it fails. A task whose command is Vale counts
  ([ADR-0031, task runner](ADR-0031-task-runner.md)).

For each sentence length ruled as a number, it fails when the Vale rule is
missing, does not match, or is enabled nowhere. Which files it covers is
yours to choose.

For each summary budget ruled as a number, it fails on a file with no
summary, or one over budget. `change` covers the proposals in progress, when
ADR-0016 rules `openspec`.

**What the check does not see.** It does not run Vale on your prose: CI does.
It does not read `writing.loanwords`, lists, pull request bodies, or the
style of sentences beyond their length. No instruction asks for the summary:
an agent that forgets it learns it from the check.

**`rejected` means the repository keeps no glossary** and no rule on
sentences, and lets agents pick their words. Every key is required, except
`summary.track`: an empty key is not a value. The value is written in this
file and nowhere else; whoever needs it links here. See ADR-0001 for the
check command.

**Revisions.** What changed in the convention at each revision, and what
a repository that already ruled must rule on again.

- Revision 2: a new key, `writing.reading_time` (`adr`, `change`, `docs`, `pull_request`; recommended 2, 2, 2 and 1 minutes), with a Vale rule that warns. Rule on `writing.reading_time`; nothing else to rule on again.
- Revision 3: the reading-time rule is a Vale `script` rule that counts the words of tables, as this ADR says it should. The `metric` rule of revision 2 counted none. The keys are unchanged: nothing to rule on again; replace `.vale/styles/ReadingTime/*.yml` with what the check prints. Pages heavy with tables may now warn.
- Revision 4: a new key, `writing.reading_time.track`, for a repository that publishes a track: each of its ADRs, counting only `## Context` and `## Decision`. Empty, it takes the value of `adr`. Nothing to rule on again; in a track repository, commit the `Track.yml` rule and the `.vale.ini` section `ontrack check` prints, or rule `track: none`.
- Revision 5: a new key, `writing.sentence_length`, with one threshold per language. The recommended value is 25 words, in English and in French. A Vale `occurrence` rule warns past it. A fourth fixed rule: one idea per sentence, and a list for three or more parallel items. The two glossary instructions merge into one; their meaning is unchanged. Rule on `writing.sentence_length`. Until you do, the check skips it. Then commit the rule and the `.vale.ini` lines `ontrack check` prints.
- Revision 6: a new key, `writing.summary`, under `adr`, `change` and `track`, recommended 40 words, and a fifth fixed rule. An ADR or a change proposal opens on a `summary:` in its frontmatter that states the decision first. The check blocks on a missing or oversized summary. A ruled local ADR may keep none. Rule on `writing.summary`; until you do, the check skips it.
- Revision 7: the reading budgets move to [ADR-0029, reading load](ADR-0029-reading-load.md), with their instruction and their layers. `writing.reading_time` goes. Rule ADR-0029, giving `reading.budget` the values you gave `writing.reading_time`; the Vale rules and `.vale.ini` sections stay. Until you do, the check still verifies a `writing.reading_time` your ruling holds.
