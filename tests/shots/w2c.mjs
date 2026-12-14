// Headless screenshots of the W2c screens. Needs the dev server on 4323 (npx vite --port 4323 --host 127.0.0.1).
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const BASE = process.env.W2C_BASE ?? 'http://127.0.0.1:4323/steady/tests/shots/harness.html';
const SIZES = [[320, 700], [390, 844], [1280, 800]];
const SCREENS = [['move', '#/move'], ['journal', '#/journal'], ['settings', '#/settings']];
const DAYS = [null, 1, 75];
mkdirSync('shots/w2c', { recursive: true });

const browser = await chromium.launch(); // headless by default
for (const theme of ['light', 'dark']) {
  for (const [w, h] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    for (const [name, hash] of SCREENS) {
      for (const day of DAYS) {
        if (day && name !== 'move' && name !== 'journal') continue;
        const q = `?demo=1&theme=${theme}${day ? `&day=${day}` : ''}`;
        await page.goto(`${BASE}${q}${hash}`);
        await page.waitForSelector('main');
        await page.waitForTimeout(250);
        await page.screenshot({ path: `shots/w2c/${name}-${theme}-${w}${day ? `-d${day}` : ''}.png`, fullPage: true });
      }
    }
    // Extra states
    await page.goto(`${BASE}?demo=1&theme=${theme}#/move`);
    await page.waitForSelector('main');
    await page.getByRole('button', { name: /^start$/i }).first().click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `shots/w2c/player-ready-${theme}-${w}.png` });
    await page.getByRole('button', { name: /start|begin|go/i }).last().click();
    await page.waitForTimeout(1300);
    await page.screenshot({ path: `shots/w2c/player-run-${theme}-${w}.png` });
    await ctx.close();
  }
}
await browser.close();
console.log('done');
