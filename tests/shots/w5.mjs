// Headless screenshots for W5: herbarium, specimen sheets, field guide.
// Usage: node tests/shots/w5.mjs [baseUrl] [nameFilter]   (default http://127.0.0.1:4321/steady/)
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const base = process.argv[2] ?? 'http://127.0.0.1:4321/steady/';
const only = process.argv[3];
const out = 'shots/w5';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ headless: true });
const sizes = [[320, 700, 'm320', 'dark'], [390, 844, 'm390', 'light'], [1280, 900, 'd1280', 'light']];

for (const [w, h, tag, scheme] of sizes) {
  for (const [name, q] of [['d38', '?demo=1'], ['d75', '?demo=1&day=75']]) {
    if (only && !`${name}-${tag}`.includes(only)) continue;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(`${base}${q}#/journey`);
    await page.waitForSelector('.herb', { timeout: 8000 });
    await page.waitForTimeout(1200);
    await page.locator('.herb').screenshot({ path: `${out}/herb-${name}-${tag}-${scheme}.png` });
    await page.locator('.guide').screenshot({ path: `${out}/guide-${name}-${tag}-${scheme}.png` });
    for (const [label, day] of [['rare', 38], ['common', 5]]) {
      const cell = page.locator(`.cell[aria-label^="Day ${day},"]`);
      await cell.scrollIntoViewIfNeeded();
      await cell.click();
      await page.getByRole('dialog').waitFor();
      await page.waitForTimeout(900);
      await page.screenshot({ path: `${out}/sheet-${label}-${name}-${tag}-${scheme}.png` });
      await page.keyboard.press('Escape');
      await page.getByRole('dialog').waitFor({ state: 'detached' });
      await page.waitForTimeout(200);
    }
    await ctx.close();
  }
}
await browser.close();
console.log('done');
