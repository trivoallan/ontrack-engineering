# Update dependencies with Dependabot

A how-to for [ADR-0018, dependencies](../../adr/ADR-0018-dependencies.md), with
`updater: dependabot`. With Renovate, the cooldown is `minimumReleaseAge`, and
automerge lives in its configuration.

## Propose the updates

For a repository with a `package.json` and workflows:

```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: npm
    directory: /
    schedule:
      interval: weekly
    cooldown:
      default-days: 3
  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: weekly
    cooldown:
      default-days: 3
```

**Dependabot updates a SHA pin, it does not create one.** An action written
`@v4` stays a tag. Review still enforces the pinning rule of
[ADR-0011, forge and CI](../../adr/ADR-0011-forge-and-ci.md).

## Merge them without a person

With `automerge: patch` or `minor`, write a workflow that:

- runs on `pull_request`, never `pull_request_target`, and only when the pull
  request's author is `dependabot[bot]`;
- reads the update type with `dependabot/fetch-metadata`, pinned by SHA;
- acts only on `version-update:semver-patch`, or `-minor` if you ruled `minor`;
- never acts on the `github-actions` ecosystem;
- declares its `permissions:` (`contents: write`, `pull-requests: write`)
  instead of relying on defaults;
- runs `gh pr merge --auto` with the merge method ruled in
  [ADR-0009, branching](../../adr/ADR-0009-branching.md).

`--auto` merges only once the required checks pass. Turn on "Allow auto-merge"
in the repository settings: it needs it.

Workflows triggered by Dependabot see Dependabot secrets, not Actions secrets.
This one needs none.
