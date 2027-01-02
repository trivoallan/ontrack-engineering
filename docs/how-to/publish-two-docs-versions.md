# Publish two versions of the docs

A how-to for [ADR-0008, documentation](../../adr/ADR-0008-documentation.md),
with `docs.channels: [release, main]`. The latest release is served at the
site's root, and the default branch under `next/`.

## 1. Run one workflow on both pushes

```yaml
on:
  push:
    branches: [main]
    tags: ['v*']
```

GitHub Pages holds one site per repository, and each deploy replaces all of it.
A workflow for tags and another for the default branch would each erase the
other's pages.

## 2. Build each version from its own commit

A site often imports the code it documents, so the pages of one commit only
build against that commit.

1. Check out the latest release and the default branch into two folders.
2. Build each one.
3. Set the base path of the default branch to `next/`.
4. Deploy one artifact that holds both.

Before the first release, build the default branch alone, at the root.

## 3. Add a banner

On the pages under `next/`, point to the released documentation. A reader may
land there from a search engine.

Nothing is copied between versions, and no page waits for the release. An agent
writes a feature's pages in the pull request that adds the feature.
