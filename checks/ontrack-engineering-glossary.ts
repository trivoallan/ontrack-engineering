#!/usr/bin/env node
// ontrack-engineering-glossary <glossary path>
// Writes ADR-0028's Vale styles from the glossary, from the repository's root.
// It never deletes: the check reports a style the glossary no longer asks for.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { parseGlossary, renderFiles } from './glossary.ts';

function main([path]: string[]): number {
  if (!path) {
    console.error('usage: ontrack-engineering-glossary <glossary path>');
    return 1;
  }
  let text;
  try {
    text = readFileSync(path, 'utf8');
  } catch {
    console.error(`cannot read ${path}`);
    return 1;
  }
  const glossary = parseGlossary(text);
  if (glossary.errors.length) {
    for (const e of glossary.errors) console.error(`${path}: ${e}`);
    return 1;
  }
  for (const [file, content] of renderFiles(glossary, path)) {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
    console.log(`wrote ${file}`);
  }
  return 0;
}

process.exitCode = main(process.argv.slice(2));
