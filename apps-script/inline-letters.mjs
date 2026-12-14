#!/usr/bin/env node
// Copies letters.seed.json into the LETTERS_SEED block of Code.gs (Apps Script can't read repo files, so the seed
// has to travel inside the pasted script). Run after editing letters.seed.json:  node apps-script/inline-letters.mjs
// `--check` exits 1 when Code.gs is out of date (used by the tests).
import fs from 'node:fs';
const dir = new URL('.', import.meta.url);
const seed = JSON.parse(fs.readFileSync(new URL('letters.seed.json', dir), 'utf8'));
for (const l of seed) {
  for (const k of ['id', 'unlock_day', 'kind', 'title', 'body']) if (l[k] === undefined || l[k] === '') throw new Error(`letter ${l.id ?? '?'} is missing ${k}`);
}
const src = fs.readFileSync(new URL('Code.gs', dir), 'utf8');
const begin = src.indexOf('// LETTERS_SEED_BEGIN');
const endMark = '// LETTERS_SEED_END';
const end = src.indexOf(endMark);
if (begin < 0 || end < 0) throw new Error('markers not found in Code.gs');
const beginLineEnd = src.indexOf('\n', begin) + 1;
const block = `var LETTERS_SEED = ${JSON.stringify(seed, null, 2)};\n`;
const next = src.slice(0, beginLineEnd) + block + src.slice(end);
if (process.argv.includes('--check')) { process.exit(next === src ? 0 : 1); }
fs.writeFileSync(new URL('Code.gs', dir), next);
console.log(`inlined ${seed.length} letters into Code.gs`);
