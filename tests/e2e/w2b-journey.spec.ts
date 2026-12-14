import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('herbarium renders 75 leaves in five chapters and today is marked', async ({ page }) => {
  await page.goto('index.html?demo=1#/journey');
  await expect(page.locator('.herb__chapter')).toHaveCount(5);
  await expect(page.locator('.cell')).toHaveCount(75);
  await expect(page.locator('.cell[aria-current="date"]')).toHaveCount(1);
  await expect(page.locator('.cell[aria-current="date"]')).toHaveAttribute('aria-label', /^Day 38/);
  await expect(page.locator('.seal-tile')).toHaveCount(24);
  await expect(page.locator('.level__name')).not.toBeEmpty();
});

test('day sheet opens, lets a habit be edited, and closes with Escape', async ({ page }) => {
  await page.goto('index.html?demo=1#/journey');
  await page.locator('.cell[aria-current="date"]').click();
  const sheet = page.getByRole('dialog');
  await expect(sheet).toBeVisible();
  const first = sheet.locator('.drow').first();
  await first.getByRole('radio', { name: /^Not today|^Skip|none/i }).or(first.getByRole('radio').last()).click();
  await expect(first.locator('.drow__val')).toHaveText('');
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
});

test('locked letters show only an unlock day', async ({ page }) => {
  await page.goto('index.html?demo=1&day=3#/journey');
  const locked = page.locator('.letter-row.is-locked').first();
  await expect(locked).toContainText(/day \d+/i);
  await expect(page.locator('.letters__list button.letter-row').first()).toBeVisible();
});

test('day 1 and day 76 do not break', async ({ page }) => {
  for (const d of [1, 76]) {
    await page.goto(`index.html?demo=1&day=${d}#/journey`);
    await expect(page.locator('.cell')).toHaveCount(75);
  }
});

test('no horizontal overflow at 320px and no axe violations', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('index.html?demo=1#/journey');
  await page.waitForSelector('.cell');
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(over).toBeLessThanOrEqual(0);
  const res = await new AxeBuilder({ page }).analyze();
  expect(res.violations.map((v) => `${v.id}: ${v.nodes[0]?.html.slice(0, 80)}`)).toEqual([]);
});
