## ADDED Requirements

### Requirement: ADR-0012 asks when a version goes out
ADR-0012 SHALL be at revision 6 and ask two keys, both required:

- `delivery.cadence`, which is one of:
  - `continuous`: each merge that changes the version is released, with no further act;
  - `train`: changes wait for the day the repository set, when a person releases them;
  - `on-demand`: a person releases when they judge it useful;
  - `none`, with `delivery.release_tool: none`;
- `delivery.train`: the train's rhythm in words, or `none` when the cadence is not `train`.

It SHALL recommend no value for either, say when each cadence fits, and say that the agent asks. One instruction SHALL tell the agent to say when a merged change will ship, from these keys, and never to merge a release pull request to respect a date.

#### Scenario: No recommended cadence
- **WHEN** ADR-0012's table of recommended values is read
- **THEN** `delivery.cadence` and `delivery.train` hold no recommended value, and the agent is told to ask

#### Scenario: What to rule on again
- **WHEN** ADR-0012's Revisions list is read
- **THEN** its `Revision 6:` entry names `delivery.cadence` and `delivery.train` as the keys to rule on

#### Scenario: The schema reads the keys
- **WHEN** a ruled ADR-0012 holds `delivery.cadence: train` and `delivery.train: every other Tuesday`
- **THEN** the schema accepts it, and refuses either key left empty or another cadence
