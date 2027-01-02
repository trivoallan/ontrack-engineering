## ADDED Requirements

### Requirement: ADR-0034 work in progress check
`ontrack-engineering-check ADR-0034` SHALL read `wip.open_prs` and `wip.pr_size`, each a positive whole number or `none`. `none` SHALL turn the rule off. An empty key or another value SHALL fail, and one run SHALL report both keys.

- **The count.** It SHALL rank by number the open pull requests that are ready for review. It SHALL leave out drafts, those of an account of type `Bot`, and those whose branch starts with the prefix of `delivery.release_tool` (ADR-0012, delivery). The first `wip.open_prs` SHALL pass and the others fail. The message SHALL name those that hold the places, and say to run the job again once one is merged. A pull request left out SHALL never fail on the count.
- **The size.** It SHALL add the lines added and removed since the branch the pull request targets, or `--from`. It SHALL leave out the files `.gitattributes` marks `linguist-generated`. Above `wip.pr_size`, it SHALL fail unless the description holds a line `Oversized: <reason>` with a reason, outside an HTML comment and other than that placeholder. It SHALL size a fork's pull request whatever its branch is named.
- **The forge.** It SHALL read the pull requests and the description live, never from the event. In GitHub Actions, it SHALL use `gh`. In GitLab CI, it SHALL use `curl` and `GITLAB_TOKEN`, and the same rules apply to merge requests. Within the size and with `wip.open_prs: none`, it SHALL NOT call the forge.
- **Not read.** When the forge cannot be read, or outside a pull request, it SHALL exit `78` and say what it did not read.

#### Scenario: A fourth pull request
- **WHEN** `wip.open_prs` is `3` and four pull requests are ready
- **THEN** the three with the lowest numbers pass, and the fourth exits `1` and names them

#### Scenario: No place taken
- **WHEN** the limit is reached and the run is on a draft, a bot's pull request or the release one
- **THEN** the check does not fail on the count

#### Scenario: Over the size
- **WHEN** `wip.pr_size` is `400` and a pull request changes 401 lines
- **THEN** the check exits `1` without an `Oversized:` line or with an empty reason, and passes with a reason

#### Scenario: Generated file
- **WHEN** a pull request changes 900 lines of a file marked `linguist-generated` and 10 of another
- **THEN** the check reads 10 changed lines

#### Scenario: Forge not read
- **WHEN** the check runs outside the forge's CI with `wip.open_prs: 3`
- **THEN** it exits `78` and says the open pull requests are not read

#### Scenario: On GitLab
- **WHEN** ADR-0011 (forge and CI) rules `forge.vendor: gitlab` and the pipeline is a merge request's
- **THEN** the merge requests are ranked by their number in the project, and an author whose account GitLab marks as a bot takes no place
