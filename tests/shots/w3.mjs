// Headless screenshots for W3: every tab, onboarding, key sheets and moments.
// Usage: node tests/shots/w3.mjs [baseUrl] [nameFilter]   (default http://127.0.0.1:4321/steady/)
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const base = process.argv[2] ?? 'http://127.0.0.1:4321/steady/';
const only = process.argv[3];
const out = 'shots/w3';
mkdirSync(out, { recursive: true });
const sizes = [[320, 700, 'm320'], [390, 844, 'm390'], [1280, 800, 'd1280']];
const browser = await chromium.launch({ headless: true });

async function shoot(name, query, hash, { w, h, tag }, scheme, act) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(`${base}${query}#/${hash}`);
  await page.waitForSelector('#main', { timeout: 8000 });
  await page.waitForTimeout(900);
  if (act) await act(page);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${out}/${name}-${tag}-${scheme}.png`, fullPage: !act });
  await ctx.close();
}

const dialog = async (p) => { await p.getByRole('dialog').waitFor(); };
for (const scheme of ['light', 'dark']) {
  for (const [w, h, tag] of sizes) {
    const s = { w, h, tag };
    const jobs = [
      ['today', '?demo=1', 'today'], ['today-day1', '?demo=1&day=1', 'today'], ['today-day75', '?demo=1&day=75', 'today'], ['today-day76', '?demo=1&day=76', 'today'],
      ['journey', '?demo=1', 'journey'], ['move', '?demo=1', 'move'], ['progress', '?demo=1', 'progress'], ['journal', '?demo=1', 'journal'], ['settings', '?demo=1', 'settings'],
      ['onboarding', '?', 'onboarding'],
      ['moment-seal', '?demo=1&moment=seal', 'today', dialog],
      ['moment-level', '?demo=1&moment=level', 'today', dialog],
      ['moment-chapter', '?demo=1&moment=chapter', 'today', dialog],
      ['moment-comeback', '?demo=1&moment=comeback', 'today', dialog],
      ['install', '?demo=1&install=1', 'today'],
      ['habit-sheet', '?demo=1', 'today', async (p) => { await p.locator('[data-more="water"]').click(); }],
    ];
    for (const [n, q, hh, act] of jobs) if (!only || n.includes(only)) await shoot(n, q, hh, s, scheme, act);
  }
}
await browser.close();
console.log('done');
