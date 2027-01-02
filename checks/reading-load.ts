// ADR-0029 reading load: the density rules, as Vale rules the check prints and compares.
// Both warn, like the reading budgets. A repository blocks by enabling them at error in .vale.ini.

// A reference names its subject: a link whose text is a bare ADR or issue number,
// or a bare `#123` in prose, warns. `#269 (sentence length)` and `owner/repo#3` pass.
export const referenceRule = () => [
  'extends: existence',
  `message: "Name what '%s' refers to: its subject next to its number, as in '[ADR-0002, localization]' or '#269 (sentence length)'."`,
  'level: warning',
  'scope: raw',
  'nonword: true',
  'tokens:',
  "  - '\\[(?:ADR-\\d{4}|#\\d+)\\]\\('",
  "  - '(?<![\\w/&\\[`-])#\\d+\\b(?!\\]| \\(|\\w)'",
  '',
].join('\n');

// Inline code spans per 100 words of prose. Tables, fenced code, the frontmatter,
// comments and link targets are not prose; a code span's own words do not count.
export const codeSpanRule = (max: number) => [
  'extends: script',
  `message: "Inline code over the budget of ${max} spans per 100 words."`,
  'level: warning',
  'scope: raw',
  'script: |',
  '  text := import("text")',
  '  fmt := import("fmt")',
  '  matches := []',
  '  body := text.re_replace(`(?s)\\A---\\n.*?\\n---\\n`, scope, "")',
  '  body = text.re_replace(`(?s)<!--.*?-->`, body, "")',
  '  body = text.re_replace(`\\]\\([^)]*\\)`, body, "]")',
  '  body = text.re_replace(`https?://\\S+`, body, "")',
  '  words := 0',
  '  spans := 0',
  '  fenced := false',
  '  for line in text.split(body, "\\n") {',
  '    t := text.trim_space(line)',
  '    if text.has_prefix(t, "```") || text.has_prefix(t, "~~~") {',
  '      fenced = !fenced',
  '    } else if !fenced && !text.has_prefix(t, "|") {',
  '      spans += len(text.re_find("`[^`]+`", line, -1) || [])',
  '      prose := text.re_replace("`[^`]+`", line, "")',
  "      words += len(text.re_find(`[\\p{L}\\p{N}][\\p{L}\\p{N}'’-]*`, prose, -1) || [])",
  '    }',
  '  }',
  `  if words > 0 && spans * 100 > ${max} * words {`,
  `    matches = append(matches, {begin: 0, end: 1, message: fmt.sprintf("%.1f code spans per 100 words of prose, over the budget of ${max}: put keys and paths in a table or a code block.", spans * 100.0 / words)})`,
  '  }',
  '',
].join('\n');
