# Check reading load with Vale

A how-to for [ADR-0029, reading load](../../adr/ADR-0029-reading-load.md). Do it
in the pull request that rules the ADR.

If you ruled [ADR-0028, writing](../../adr/ADR-0028-writing.md) before its
revision 7, give `reading.budget` the values of `writing.reading_time`. Your
rules and sections stay as they are.

1. Commit the rules `ontrack check` prints, in `.vale/styles/`:

   | Rule | When |
   | --- | --- |
   | `ReadingTime/Adr.yml`, `Change.yml`, `Docs.yml`, `Track.yml` | for each budget ruled as a number |
   | `ReadingLoad/References.yml` | always |
   | `ReadingLoad/CodeSpans.yml` | unless `code_spans` is `none` |

2. Enable them in `.vale.ini`, at `MinAlertLevel = warning`:

   ```ini
   [docs/adr/local/*.md]
   ReadingTime.Adr = YES
   ReadingLoad.References = YES
   ReadingLoad.CodeSpans = YES

   # Vale's * crosses folders: name the files, then keep the archive out.
   [openspec/changes/*/{proposal,design,tasks}.md]
   ReadingTime.Change = YES

   [openspec/changes/archive/**/*.md]
   ReadingTime.Change = NO

   # With docs.root: docs. The ADRs stay out: adr covers your own.
   [docs/**/*.{md,mdx}]
   ReadingTime.Docs = YES

   [docs/adr/*/*.md]
   ReadingTime.Docs = NO

   # In a repository that publishes a track, its ADR folder (ontrack.adr).
   [adr/*.md]
   ReadingTime.Track = YES
   ```

## Block instead of warning

Once your files comply, write `= error` in place of `= YES`: Vale then fails on a
file that breaks the rule. The check accepts both.
