// Headless screenshots for W2a: Today (several days), a habit sheet, onboarding.
// Usage: node tests/shots/w2a.mjs [baseUrl]   (default http://127.0.0.1:4321/steady/)
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const base = process.argv[2] ?? 'http://127.0.0.1:4321/steady/';
const out = 'shots/w2a';
mkdirSync(out, { recursive: true });

const sizes = [[320, 700, 'm320'], [390, 844, 'm390'], [1280, 800, 'd1280']];
const schemes = ['light', 'dark'];
const browser = await chromium.launch({ headless: true });

async function shoot(name, query, hash, { w, h, tag }, scheme, act) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(`${base}${query}#/${hash}`);
  await page.waitForSelector('#main', { timeout: 8000 });
  await page.waitForTimeout(600);
  if (act) await act(page);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/${name}-${tag}-${scheme}.png`, fullPage: !act });
  await ctx.close();
}

for (const scheme of schemes) {
  for (const [w, h, tag] of sizes) {
    const s = { w, h, tag };
    await shoot('today', '?demo=1', 'today', s, scheme);
    await shoot('today-day1', '?demo=1&day=1', 'today', s, scheme);
    await shoot('today-day76', '?demo=1&day=76', 'today', s, scheme);
    await shoot('today-sheet', '?demo=1', 'today', s, scheme, async (p) => { await p.locator('[data-more="water"]').click(); });
    await shoot('onboarding-1', '?', 'onboarding', s, scheme);
    await shoot('onboarding-2', '?', 'onboarding', s, scheme, async (p) => { await p.getByTestId('ob-name').fill('Fatima'); await p.getByTestId('ob-next').click(); });
  }
}
await browser.close();
console.log('done');
