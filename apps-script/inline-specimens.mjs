#!/usr/bin/env node
// Builds specimens.seed.json from src/content/specimens.ts (+ the fixed special days from src/core/specimens.ts) and
// copies it into the SPECIMENS_SEED block of Code.gs, because Apps Script can't read repo files.
// Run after editing the specimen copy:  node apps-script/inline-specimens.mjs     (`--check` exits 1 when stale)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const dir = new URL('.', import.meta.url);
const root = fileURLToPath(new URL('..', import.meta.url));
const out = path.join(process.env.TMPDIR || os.tmpdir(), `specimens-seed-${process.pid}.mjs`);
await build({
  stdin: { contents: "export { specimens, ours } from './src/content/specimens'; export { SPECIALS } from './src/core/specimens';", resolveDir: root, loader: 'ts' },
  bundle: true, format: 'esm', outfile: out, logLevel: 'error', absWorkingDir: root,
  alias: { src: path.join(root, 'src') },
});
const { specimens, ours, SPECIALS } = await import(pathToFileURL(out).href);
fs.rmSync(out, { force: true });
const dayOf = (id) => SPECIALS.find((s) => s.id === id)?.day ?? 0;
const seed = [...specimens, ...ours].map((s) => ({ id: s.id, day: s.day ?? dayOf(s.id), name: s.name, latin: s.latin, description: s.description }));
for (const s of seed) for (const k of ['id', 'name', 'latin', 'description']) if (!s[k]) throw new Error(`specimen ${s.id ?? '?'} is missing ${k}`);
const json = JSON.stringify(seed, null, 2) + '\n';
const check = process.argv.includes('--check');
const seedFile = new URL('specimens.seed.json', dir);
const src = fs.readFileSync(new URL('Code.gs', dir), 'utf8');
const begin = src.indexOf('// SPECIMENS_SEED_BEGIN');
const end = src.indexOf('// SPECIMENS_SEED_END');
if (begin < 0 || end < 0) throw new Error('markers not found in Code.gs');
const next = src.slice(0, src.indexOf('\n', begin) + 1) + `var SPECIMENS_SEED = ${JSON.stringify(seed, null, 2)};\n` + src.slice(end);
if (check) process.exit(next === src && fs.existsSync(seedFile) && fs.readFileSync(seedFile, 'utf8') === json ? 0 : 1);
fs.writeFileSync(seedFile, json);
fs.writeFileSync(new URL('Code.gs', dir), next);
console.log(`inlined ${seed.length} specimens into Code.gs`);
