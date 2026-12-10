## Why

ADR-0028 says of the reading time: "Fenced code does not count; tables
do". The rule the package writes, a Vale `metric` rule, counts no word of
a table: Vale hands `metric` none of a table's cells. With Vale 3.30.0, a
page of 600 words in a table raises nothing, so the pages that hold
registers pass under a budget they exceed (#258).

## What Changes

- The rule under `.vale/styles/ReadingTime/` becomes a Vale `script` rule
  (`scope: raw`). Its Tengo script counts the words of the raw file,
  table cells included, and leaves out the frontmatter, fenced code, HTML
  comments and link targets. It warns past N × 200 words with the same
  message as before.
- No script is added to the package: the rule stays a Vale feature.
- ADR-0028 moves to revision 3 and names the `script` rule. The keys are
  unchanged; a repository replaces its rules with what the check prints.
- This repository's three rules are regenerated.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-checks`: the rule the ADR-0028 reading-time check expects.
- `adr-catalog`: ADR-0028 names the `script` rule, at revision 3.

## Impact

`checks/glossary.ts`, its tests, `adr/ADR-0028-writing.md` and
`.vale/styles/ReadingTime/`. Every repository that ruled a budget gets a
failing check until it replaces its rules, and pages heavy with tables
may start to warn.
