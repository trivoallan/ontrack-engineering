## ADDED Requirements

### Requirement: ADR-0012 check of the cadence
`ontrack-engineering-check ADR-0012` SHALL read `delivery.cadence` and `delivery.train`.

- With both keys absent, as in a ruling taken before revision 6, it SHALL NOT fail on them. It SHALL say what to rule on.
- It SHALL fail when one key is empty, or absent while the other is there, and when the cadence is not `continuous`, `train`, `on-demand` or `none`.
- It SHALL fail on `train` with `delivery.train: none`, and on a rhythm with another cadence.
- It SHALL fail on the cadence `none` with a release tool, and on another cadence with `delivery.release_tool: none`.
- When a cadence other than `none` holds, it SHALL print it, with the train's rhythm, and say that it does not verify that releases follow it.

#### Scenario: A train with its rhythm
- **WHEN** ADR-0012 rules `delivery.cadence: train` and `delivery.train: every other Tuesday`
- **THEN** the check passes on both keys, and says it does not verify that releases follow the rhythm

#### Scenario: A train without a rhythm
- **WHEN** ADR-0012 rules `delivery.cadence: train` and `delivery.train: none`
- **THEN** the check exits `1` and names both keys

#### Scenario: Versions nobody makes
- **WHEN** ADR-0012 rules `delivery.cadence: continuous` and `delivery.release_tool: none`
- **THEN** the check exits `1` and names both keys

#### Scenario: Imported before revision 6
- **WHEN** ADR-0012's ruling holds neither `delivery.cadence` nor `delivery.train`
- **THEN** the check does not fail on them, and says to rule both
