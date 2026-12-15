// Headless shots for W5b: each Just-ours specimen sheet (390 light, 320 dark) and the Today pressed moment.
// Usage: node tests/shots/w5b.mjs [baseUrl]
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const base = process.argv[2] ?? 'http://127.0.0.1:4321/steady/';
const out = 'shots/w5b';
mkdirSync(out, { recursive: true });
const days = { lily: 18, mallathon: 26, spacers: 34, middlesex: 41, bmw: 48, finsandfurs: 52, mercedes: 57, jewel: 64, goldleaf: 72 };
const browser = await chromium.launch({ headless: true });
for (const [w, h, tag, scheme] of [[390, 844, 'm390', 'light'], [320, 700, 'm320', 'dark']]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(`${base}?demo=1&day=75#/journey`);
  await page.waitForSelector('.herb', { timeout: 8000 });
  await page.waitForTimeout(1000);
  for (const [id, day] of Object.entries(days)) {
    const cell = page.locator(`.cell[aria-label^="Day ${day},"]`);
    await cell.scrollIntoViewIfNeeded();
    await cell.click();
    await page.getByRole('dialog').waitFor();
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${out}/${id}-${tag}-${scheme}.png` });
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({ state: 'detached' });
    await page.waitForTimeout(150);
  }
  await page.goto(`${base}?demo=1#/`);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${out}/today-${tag}-${scheme}.png`, fullPage: true });
  await ctx.close();
}
await browser.close();
console.log('done');
