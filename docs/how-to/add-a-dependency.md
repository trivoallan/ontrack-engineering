# Add a dependency

A how-to for
[ADR-0020, adding dependencies](../../adr/ADR-0020-adding-dependencies.md). The
table after its References gives each tool's cooldown and lockfile settings.

1. Find the package's own documentation or repository. Check that the registry
   page points back to that repository.
2. In Python, take the distribution name from that documentation: `import yaml`
   comes from `PyYAML`.
3. Pick a version published at least three days ago.
4. Write the declaration:

   ```text
   Add <name>@<version>, published <date>? Source: <documentation URL>.
   Why: <what it is for>. Not covered by: <standard module, or the lines it would take>.
   Provenance: <attested | none>.
   ```

5. With `approver: person`, send it, and wait for a yes before running any
   install command.
6. Install, and commit the lockfile.
7. Put the same text in the pull request.

## A package you publish yourself

List its repository in `admission.first_party`, and name the package in the
cooldown's exclusion list. For a package `@o/pkg`, in `.npmrc`:

```ini
min-release-age-exclude[]=@o/pkg
```

Run `npm audit signatures` in a workflow. Lifting the window by hand, for one
command, leaves no trace.
