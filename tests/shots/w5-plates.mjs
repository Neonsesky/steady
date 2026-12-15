// Contact sheet of every plate, rendered headless from the pure drawing functions.
// Usage: node tests/shots/w5-plates.mjs [out.png] [scheme] [size]
import { build } from 'esbuild';
import { chromium } from '@playwright/test';
import { readFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const out = process.argv[2] ?? 'shots/w5/plates.png';
const scheme = process.argv[3] ?? 'dark';
const size = Number(process.argv[4] ?? 150);
const dir = process.env.TMPDIR || tmpdir();
mkdirSync('shots/w5', { recursive: true });
const bundle = join(dir, 'w5-species.mjs');
await build({ entryPoints: ['src/ui/art/species/index.ts'], bundle: true, format: 'esm', outfile: bundle, logLevel: 'error' });
const { DRAWINGS, layersFor } = await import(pathToFileURL(bundle).href + '?t=' + Date.now());
const tokens = readFileSync('src/styles/tokens.css', 'utf8');
const css = readFileSync('src/ui/art/species.css', 'utf8');
const rows = [
  ['bay', 'mint', 'sage', 'willow', 'lemon', 'clover'],
  ['fern', 'ginkgo', 'olive', 'eucalyptus', 'rosemary', 'lavender'],
  ['oak', 'maple', 'monstera', 'fig', 'ivy', 'birch'],
  ['cherry', 'pansy', 'cornflower', 'jasmine', 'chamomile', 'rose'],
  ['goldmaple', 'silverfern', 'desertrose', 'lotus', 'edelweiss', 'goldginkgo'],
  ['sp-sprout', 'sp-clover4', 'sp-roots', 'sp-moonflower', 'sp-acorn', 'sp-halfway'],
  ['sp-fiddlehead', 'sp-rosehip', 'sp-honesty', 'sp-crown'],
  ['goldleaf', 'lily', 'jewel', 'mercedes', 'bmw', 'middlesex'],
  ['spacers', 'mallathon', 'finsandfurs'],
];
const tier = (id) => rows.findIndex((r) => r.includes(id)) + 1;
const cell = (id) => {
  const t = Math.min(6, tier(id) > 5 ? 6 : tier(id));
  const L = layersFor(id);
  const shadow = L.filter((l) => ['fill', 'goldfill', 'stem'].includes(l.k)).map((l) => `<path class="${l.k === 'stem' ? 'sp-stem' : ''}" d="${l.d}"/>`).join('');
  const gid = 'g' + id;
  return `<figure><svg class="sp sp--t${t}" width="${size}" height="${Math.round(size * 1.3)}" viewBox="0 0 100 130"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--gold-hi)"/><stop offset=".5" stop-color="var(--gold)"/><stop offset="1" stop-color="var(--gold-lo)"/></linearGradient></defs><g style="--sp-foil:url(#${gid})"><g class="sp__shadow" transform="translate(1.6 2.2)">${shadow}</g>${L.map((l) => `<path class="sp-${l.k}" d="${l.d}"/>`).join('')}</g></svg><figcaption>${id}</figcaption></figure>`;
};
const html = `<!doctype html><html data-theme="${scheme}"><style>${tokens}${css}
body{margin:0;background:var(--paper);color:var(--ink);font:11px system-ui;padding:16px}
.row{display:flex;gap:10px;margin-bottom:14px}
figure{margin:0;text-align:center}figcaption{opacity:.6;margin-top:2px}</style><body>${rows.map((r) => `<div class="row">${r.map(cell).join('')}</div>`).join('')}</body></html>`;
const b = await chromium.launch({ headless: true });
const p = await b.newPage({ viewport: { width: 6 * (size + 10) + 40, height: 800 }, colorScheme: scheme, deviceScaleFactor: 2 });
await p.setContent(html);
await p.screenshot({ path: out, fullPage: true });
await b.close();
console.log('wrote', out, Object.keys(DRAWINGS).length, 'drawings');
