# Prepare a release

A how-to for [ADR-0012, delivery](../../adr/ADR-0012-delivery.md), with
`delivery.release_tool: release-please`.

## Write the highlights

With `delivery.release_notes: highlights`, a short text for readers heads the
release's notes on the forge.

1. Write `docs/releases/v<version>/highlights.md`. Say what the release
   brings, and what a consumer must do. In a repository that ships ADRs,
   name every ADR the release revises.
2. Name the last commit the text covers, in its frontmatter:

   ```yaml
   ---
   title: my-package 1.4.0
   covers: 035c35a
   ---
   ```

3. Merge it to the default branch before the release pull request. Never
   write it in that pull request: `release-please` rewrites it at every
   merge.
4. Let the release workflow, or `gh release edit`, prepend the text to the
   release on the forge.

**When another commit lands first**, the text may be stale. The commits that
count are those the changelog lists: `feat`, `fix`, `perf`, `revert` and
breaking changes. Read them, complete the text, then move `covers:`. The
check prints the commits the text misses. It reads the version from
`package.json` or `pyproject.toml`.

A review the release owes, such as devex, is an entry of
[ADR-0033, reviews](../../adr/ADR-0033-reviews.md) with `at: release`.

## Hold a release train

With `delivery.cadence: train`, leave the release pull request open. A
person merges it on the day `delivery.train` names.

## Version before 1.0.0

Before 1.0.0, a breaking change gives a minor version. Set this in
`release-please-config.json`:

```json
{ "bump-minor-pre-major": true }
```

Without it, the first breaking change releases 1.0.0, a promise of stability
nobody decided.

Going to 1.0.0 stays a deliberate act: a commit with the footer
`Release-As: 1.0.0`. After that, the option no longer applies. A repository
already at 1.0.0 or above does not set it.
