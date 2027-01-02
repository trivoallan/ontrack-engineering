---
summary: >-
  ADR-0001 says that ruling deletes nothing from the Consequences heading to the end of the file, and names what follows the References. No key and no revision changes.
---

Issue served: trivoallan/ontrack-engineering#295

## Why

Step 5 of ADR-0001 deletes the how-to-rule block up to the Consequences
heading. It does not say what happens to the text after the References. An
agent ruling ADR-0031 could not tell whether the table of keys and the
paragraph on `rejected` belonged to the block. It kept them by luck.

## What Changes

- Step 5 says that nothing is deleted from the Consequences heading to the end
  of the file. It names what follows the References.
- The `adr-format` spec says the same.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-format`: what a ruling keeps.

## Impact

Only ADR-0001 changes, and it keeps its `revision`: this is a wording fix. The
marker sentence of the other ADRs does not change.
