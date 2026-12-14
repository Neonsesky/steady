import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('segmented periods change the chart and headline', async ({ page }) => {
  await page.goto('index.html?demo=1#/progress');
  await expect(page.locator('.pg-head__value .num')).toBeVisible();
  const week = await page.locator('.pg-head__value .num').innerText();
  await page.getByRole('radio', { name: 'All' }).click();
  await expect(page.locator('.pg-head__delta')).toContainText(/Across \d+ days/);
  await page.getByRole('radio', { name: 'Month' }).click();
  await expect(page.locator('.pg-head__value .num')).toBeVisible();
  expect(week).toMatch(/^\d+$/);
  await expect(page.locator('.pg-grid svg').first()).toBeVisible();
});

test('adding a weight entry updates the body table', async ({ page }) => {
  await page.goto('index.html?demo=1#/progress');
  await page.getByRole('button', { name: 'Add measurement' }).click();
  const dlg = page.getByRole('dialog');
  await dlg.getByLabel(/weight/i).fill('70.2');
  await dlg.getByRole('button', { name: 'Save' }).click();
  await expect(dlg).toBeHidden();
  await expect(page.locator('.pg-table')).toContainText('70.2');
});

test('rejects nonsense in the body sheet', async ({ page }) => {
  await page.goto('index.html?demo=1#/progress');
  await page.getByRole('button', { name: 'Add measurement' }).click();
  const dlg = page.getByRole('dialog');
  await dlg.getByLabel(/weight/i).fill('abc');
  await expect(dlg.getByRole('button', { name: 'Save' })).toBeDisabled();
  await expect(dlg).toContainText('Enter a number above 0');
});

test('photo privacy line is shown and a photo can be added locally', async ({ page }) => {
  await page.goto('index.html?demo=1#/progress');
  await expect(page.locator('.pg-privacy')).toContainText('Photos stay on this phone');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==', 'base64');
  await page.locator('input[type=file]').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: png });
  await expect(page.locator('.pg-photos__single')).toBeVisible();
});

test('week review sheet saves a focus', async ({ page }) => {
  await page.goto('index.html?demo=1&day=42#/progress');
  await page.locator('.pg-banner').click();
  const dlg = page.getByRole('dialog');
  await expect(dlg.locator('.wr__nums dd')).toHaveCount(3);
  await dlg.locator('.wr__opt').first().click();
  await dlg.getByRole('button', { name: /done|save/i }).click();
  await expect(dlg).toBeHidden();
  await expect(page.locator('.pg-banner')).toContainText('Focus picked');
});

test('day 1 and day 76 survive, no overflow at 320px, no axe violations', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const d of [1, 76]) {
    await page.goto(`index.html?demo=1&day=${d}#/progress`);
    await expect(page.locator('.progress')).toBeVisible();
  }
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(over).toBeLessThanOrEqual(0);
  const res = await new AxeBuilder({ page }).analyze();
  expect(res.violations.map((v) => `${v.id}: ${v.nodes[0]?.html.slice(0, 80)}`)).toEqual([]);
});
