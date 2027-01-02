# Build the docs with Starlight

A how-to for [ADR-0008, documentation](../../adr/ADR-0008-documentation.md),
with `docs.tool: starlight`.

## Read the pages from docs/

Starlight expects `src/content/docs/`. Point its `docs` collection at your
root with Astro's `glob` loader, in `src/content.config.ts`:

```ts
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { docsSchema } from '@astrojs/starlight/schema';

export const collections = {
  docs: defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './docs' }),
    schema: docsSchema(),
  }),
};
```

Each page then needs a `title:` in its frontmatter.

## Choose what else to publish

This pattern also publishes `docs/adr/` and `docs/architecture/`. Who may read
those is not `docs.audience`: see
[ADR-0010, architecture documentation](../../adr/ADR-0010-architecture-documentation.md).
To publish the user documentation only, exclude them:

```ts
loader: glob({ pattern: ['**/*.{md,mdx}', '!adr/**', '!architecture/**'], base: './docs' }),
```

## Show the diagrams

- **Mermaid** needs the `astro-mermaid` integration. It renders in the browser,
  and adds nothing to the build.
- **LikeC4 views** embed through its Vite plugin, with no generation step.
