// Headless screenshots of the W2b screens (Journey, Progress). Run: node tests/shots/w2b.mjs
// Needs a dev server on 127.0.0.1:4322 (npx vite --host 127.0.0.1 --port 4322).
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const BASE = process.env.W2B_BASE ?? 'http://127.0.0.1:4322/steady/src/screens/Progress/harness/index.html';
const OUT = 'shots/w2b';
const sizes = [['320', 320, 700], ['390', 390, 844], ['1280', 1280, 800]];
const runs = [
  ['journey', 'day38', '?demo=1', '#/journey'],
  ['journey', 'day1', '?demo=1&day=1', '#/journey'],
  ['journey', 'day75', '?demo=1&day=75', '#/journey'],
  ['journey', 'day76', '?demo=1&day=76', '#/journey'],
  ['progress', 'day38', '?demo=1', '#/progress'],
  ['progress', 'day1', '?demo=1&day=1', '#/progress'],
  ['progress', 'day75', '?demo=1&day=75', '#/progress'],
];
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ headless: true });
for (const theme of ['light', 'dark']) {
  for (const [sz, w, h] of sizes) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, colorScheme: theme, reducedMotion: 'reduce' });
    for (const [screen, tag, qs, hash] of runs) {
      const page = await ctx.newPage();
      await page.goto(`${BASE}${qs}&theme=${theme}${hash}`);
      await page.waitForSelector('main.screen');
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${OUT}/${screen}-${tag}-${sz}-${theme}.png`, fullPage: true });
      await page.close();
    }
    await ctx.close();
  }
}
await browser.close();
console.log('done');
