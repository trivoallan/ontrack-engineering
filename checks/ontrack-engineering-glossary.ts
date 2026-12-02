#!/usr/bin/env node
// ontrack-engineering-glossary <glossary path>
// Writes ADR-0028's Vale rule from the glossary, from the repository's root.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { parseGlossary, renderRule, RULE_PATH } from './glossary.ts';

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
  const { swaps, errors } = parseGlossary(text);
  if (errors.length) {
    for (const e of errors) console.error(`${path}: ${e}`);
    return 1;
  }
  mkdirSync(dirname(RULE_PATH), { recursive: true });
  writeFileSync(RULE_PATH, renderRule(swaps, path));
  console.log(`wrote ${RULE_PATH}, ${swaps.length} term(s) to avoid`);
  return 0;
}

process.exitCode = main(process.argv.slice(2));
