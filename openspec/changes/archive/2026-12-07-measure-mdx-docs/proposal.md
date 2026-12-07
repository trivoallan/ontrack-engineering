## Why

The `docs` reading budget of ADR-0028 asks for `[<docs.root>/**/*.md]`,
so Vale never measures `.mdx` pages. With `docs.tool: starlight`
(ADR-0008), tutorials and landing pages are often `.mdx`: in
trivoallan/ontrack, `tutorial.mdx` reads in about 6 minutes and no
warning says so (#247). Vale 3 reads MDX natively: imports and
components are not counted as words.

## What Changes

- The `docs` budget asks for `[<docs.root>/**/*.{md,mdx}]`.
- When the documentation root tracks no `.mdx` file, the check still
  accepts the old `[<docs.root>/**/*.md]` section, so a repository
  without MDX has nothing to change.
- ADR-0028's `.vale.ini` example shows the new section. No key or
  recommendation moves: the revision stays 2.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-checks`: the section the ADR-0028 reading-time check asks for `docs`.

## Impact

`checks/ontrack-engineering-check.ts`, its tests, and
`adr/ADR-0028-writing.md`. A repository with `.mdx` pages that wired
the old section gets a failing check that prints the section to write.
