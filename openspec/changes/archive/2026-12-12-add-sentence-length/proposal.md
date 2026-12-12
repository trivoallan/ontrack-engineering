## Why

ADR-0028 rules the words (the glossary) and the length (the reading time), not the sentences. An agent writes long ones, and a reader of English as a second language loses the thread. On the track's own ADRs, Vale finds 186 sentences over 25 words (#269).

## What Changes

- A fourth fixed rule in ADR-0028: one idea per sentence; a list for three or more parallel items or steps; the reasoning stays in prose.
- A key `writing.sentence_length.<language>`, a number of words or `none`, recommended 25 in English (GOV.UK) and in French (*Rédiger… simplement*).
- A Vale `occurrence` rule per language ruled as a number, at `warning`, in `.vale/styles/SentenceLength/<Language>.yml`. The check prints it when it is missing or stale, and asks for a `.vale.ini` section that enables it. Which files it covers is the repository's choice.
- The two glossary instructions merge into one, so the sentence rule fits in ADR-0028's three instructions.
- ADR-0028 moves to revision 5. This repository enables the rule on the track's ADRs. Their long sentences are rewritten in a follow-up pull request.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-catalog`: ADR-0028 holds `writing.sentence_length` and the sentence rule, at revision 5.
- `adr-checks`: the ADR-0028 check verifies the sentence-length rules.

## Impact

`checks/glossary.ts`, `checks/ontrack-engineering-check.ts`, their tests, `adr/ADR-0028-writing.md`, `.vale.ini` and `.vale/styles/SentenceLength/`. A repository that ruled revision 4 keeps passing: the check says the key is not ruled yet, and checks it once it is.
