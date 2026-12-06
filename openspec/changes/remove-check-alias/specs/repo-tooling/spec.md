# Spec Delta

## MODIFIED Requirements

### Requirement: Branch names are checked against ADR-0009
This repository's copy of ADR-0009 SHALL carry
`check: npx --no-install ontrack-engineering-check ADR-0009`, so that `ontrack check`
runs it. The required `test` job of the pull request workflow (ADR-0011)
SHALL run the ADR-0009 check of the pull request's own checkout on the pull
request's head branch, so that a failing check blocks the merge.

#### Scenario: Check line present
- **WHEN** the frontmatter of `docs/adr/trivoallan/ADR-0009-branching.md` is read
- **THEN** it holds `check: npx --no-install ontrack-engineering-check ADR-0009`

#### Scenario: Tool-named branch refused
- **WHEN** a pull request's head branch is `tritri/fix-wiring-rows`
- **THEN** the gate fails and its output names the allowed prefixes `feat, fix, docs, chore`

#### Scenario: Conforming branch accepted
- **WHEN** a pull request's head branch is `fix/wiring-rows`
- **THEN** the ADR-0009 step of the gate passes

### Requirement: Committed Claude Code project settings
The repository SHALL track `.claude/settings.json`. It SHALL declare exactly
one marketplace in `extraKnownMarketplaces`, the repository's own, as a
`directory` source with path `./marketplace`, and SHALL list in
`enabledPlugins` one `<plugin>@<that marketplace>` entry per plugin of that
marketplace, plus only the `claude-security@claude-plugins-official` entry
the departure in ADR-0017 declares.

#### Scenario: ADR-0017 check passes
- **WHEN** `npx --no-install ontrack-engineering-check ADR-0017` runs on the default branch
- **THEN** it exits `0` and reports `.claude/settings.json` found

#### Scenario: No third-party marketplace
- **WHEN** `.claude/settings.json` is read
- **THEN** every key of `extraKnownMarketplaces` is the name in `marketplace/.claude-plugin/marketplace.json`, and its source is `{ "source": "directory", "path": "./marketplace" }`

#### Scenario: Enabled plugins match the marketplace
- **WHEN** the plugin names of the `@ontrack-trivoallan-tools` entries in `enabledPlugins` and in the marketplace are compared
- **THEN** they are the same set

#### Scenario: Only the declared departure
- **WHEN** the `enabledPlugins` entries not ending in `@ontrack-trivoallan-tools` are listed
- **THEN** the list is exactly `claude-security@claude-plugins-official`, and ADR-0017 holds a `**Departure:` paragraph naming it
