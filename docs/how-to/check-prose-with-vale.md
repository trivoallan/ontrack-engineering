# Check prose with Vale

A how-to for [ADR-0028, writing](../../adr/ADR-0028-writing.md), once you
have [a glossary](start-a-glossary.md).

## 1. Generate the styles

Run this now, and after every change to the glossary. Commit what it writes.

```sh
npx --no-install ontrack-engineering-glossary docs/glossary.md
```

Each language with something to check gets a folder,
`.vale/styles/Glossary<Language>/`. The generator deletes nothing: remove a
style yourself when its column goes. It knows French typography only:
guillemets « », and a space, no-break or not, before `;`, `:`, `!` and `?`.

For each language whose sentence length is a number, commit the rule
`ontrack check` prints, such as `.vale/styles/SentenceLength/French.yml`.

## 2. Enable them

```ini
StylesPath = .vale/styles
# warning, not error: the sentence rules warn.
MinAlertLevel = warning

[*.{md,mdx}]
BasedOnStyles = GlossaryFrench

# The glossary lists the forms to avoid: Avoid would flag every one.
[docs/glossary.md]
GlossaryFrench.Avoid = NO

# The files a sentence rule covers; ADR-0029's sections are a good start.
[docs/adr/local/*.md]
SentenceLength.French = YES
```

Name the style of your documentation language. If you write in two, give each
its section, such as `[docs/en/**.md]` and `[docs/fr/**.md]`. A language with
nothing to check has no style, and needs no line. If the
typography rule is too noisy, add `GlossaryFrench.Typography = NO`.

## 3. Run Vale in CI

The action passes on errors unless told otherwise:

```yaml
- uses: vale-cli/vale-action@<sha> # v3
  with:
    fail_on_error: true
    version: <x.y.z>
```

Pin the action by commit SHA. A pipeline that runs `vale` itself pins it as
[ADR-0025, tools](../../adr/ADR-0025-tools.md) says. On GitLab, the check
looks for `vale` in `.gitlab-ci.yml`.

## Optional: two local hooks

They answer before CI, with the Vale your tool manager pins (ADR-0025, tools).
`git commit --no-verify` skips them, so CI stays the
gate, and the check does not look for them.

`pre-commit` lints the staged files, as they are on disk:

```sh
files=$(git diff --cached --name-only --diff-filter=ACM -- '*.md')
[ -z "$files" ] || vale $files
```

`commit-msg` is the only place a commit message meets Vale. It drops git's
comments and the Conventional Commits prefix, whose colon French typography
would flag:

```sh
grep -v '^#' "$1" | sed -E '1s/^[a-z]+(\([^)]*\))?!?: //' | vale --config=.vale/commit.ini --ext=.md
```

It uses the style of your commit language:

```ini
# .vale/commit.ini
StylesPath = styles
[*]
BasedOnStyles = GlossaryFrench
```
