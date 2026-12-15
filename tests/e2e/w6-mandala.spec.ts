import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.use({ viewport: { width: 390, height: 844 } });

const settled = (page: import('@playwright/test').Page) => page.waitForFunction(() => { const t = document.querySelector('.mdm__text'); return !t || (getComputedStyle(t).opacity === '1' && !t.getAnimations().length); });
const open = (page: import('@playwright/test').Page, what: string) => page.goto(`/steady/?demo=1&day=75&mandala=${what}`);

test('chapter moment: mandala draws, then title, note and buttons arrive', async ({ page }) => {
  await open(page, '2');
  await expect(page.locator('.mdl')).toBeVisible();
  await expect(page.locator('.mdm__text')).not.toHaveClass(/is-in/);
  // The text cues in at about 3.3 s on its own.
  await expect(page.getByRole('heading', { name: 'Chapter two, pressed' })).toBeVisible({ timeout: 8000 });
  await expect(page.locator('.mdm__note')).toContainText('From Nirsh');
  await expect(page.getByRole('button', { name: 'Save as wallpaper' })).toBeEnabled();
  await page.getByRole('button', { name: 'Keep it' }).click();
  await expect(page.locator('.mdl')).toHaveCount(0);
});

test('finale: tap skips to the final frame at once', async ({ page }) => {
  await open(page, 'finale');
  await expect(page.locator('.mdl')).toBeVisible();
  await expect(page.locator('.mdm__text')).not.toHaveClass(/is-in/);
  await page.locator('.mdm__art').click();
  await expect(page.getByText('Seventy-five days. All of them yours.').first()).toBeVisible({ timeout: 1500 });
  await expect(page.locator('[data-petal]')).toHaveCount(50);
  const opacities = await page.$$eval('[data-petal]', (els) => els.map((e) => getComputedStyle(e).opacity));
  expect(opacities.every((o) => o === '1')).toBe(true);
  await expect(page.getByRole('button', { name: 'Open the day 75 letter' })).toBeVisible();
});

test('wallpaper downloads as a 1290 x 2796 PNG', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); });
  await open(page, 'finale');
  await page.locator('.mdm__art').click();
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save as wallpaper' }).click();
  const file = await dl;
  expect(file.suggestedFilename()).toBe('steady-mandala.png');
  const path = await file.path();
  const buf = (await import('node:fs')).readFileSync(path!);
  expect(buf.subarray(1, 4).toString()).toBe('PNG');
  expect(buf.readUInt32BE(16)).toBe(1290);
  expect(buf.readUInt32BE(20)).toBe(2796);
});

test('reduced motion: the final composition arrives by crossfade', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await open(page, 'finale');
  await expect(page.getByText('Seventy-five days. All of them yours.').first()).toBeVisible({ timeout: 2500 });
  const moving = await page.evaluate(() => document.querySelectorAll('.mdl [data-petal]').length && [...document.querySelectorAll('.mdl *')].some((e) => (e as Element).getAnimations().some((a) => a.effect && (a.effect as KeyframeEffect).getKeyframes().some((k) => 'transform' in k))));
  expect(moving).toBe(false);
  await ctx.close();
});

test('Journey card opens the full view with replays; axe clean', async ({ page }) => {
  await page.goto('/steady/?demo=1&day=75#/journey');
  const card = page.getByRole('button', { name: /Your mandala.*\d+ of 75 days pressed/ });
  await expect(card).toBeVisible();
  await card.click();
  await expect(page.getByRole('button', { name: 'Replay chapter 2' })).toBeVisible();
  await settled(page);
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  await page.getByRole('button', { name: 'Replay chapter 3' }).click();
  await expect(page.getByRole('heading', { name: 'Chapter three, pressed' })).toBeVisible({ timeout: 8000 });
});

test('axe: chapter moment and finale', async ({ page }) => {
  await open(page, '4');
  await expect(page.getByRole('heading', { name: 'Chapter four, pressed' })).toBeVisible({ timeout: 8000 });
  await settled(page);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await open(page, 'finale');
  await page.locator('.mdm__art').click();
  await expect(page.getByRole('button', { name: 'Save as wallpaper' })).toBeVisible();
  await settled(page);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
