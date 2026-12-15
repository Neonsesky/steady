import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.use({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });

test('journey: a pressed cell opens its specimen sheet', async ({ page }) => {
  await page.goto('/steady/?demo=1#/journey');
  await page.waitForSelector('.herb');
  const cell = page.locator('.cell[aria-label^="Day 7,"]');
  await expect(cell).toHaveAttribute('aria-label', /pressed: Four-leaf clover/);
  await cell.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Four-leaf clover' })).toBeVisible();
  await expect(dialog.getByText('Very rare')).toBeVisible();
  await expect(dialog.getByText('Trifolium fortunatum')).toBeVisible();
  await expect(dialog.getByText(/Pressed on day 7/)).toBeVisible();
  const axe = await new AxeBuilder({ page }).include('[role="dialog"]').analyze();
  expect(axe.violations).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('journey: future cells hide their species; special days only show a dot', async ({ page }) => {
  await page.goto('/steady/?demo=1#/journey');
  await page.waitForSelector('.herb');
  const future = page.locator('.cell[aria-label^="Day 50,"]');
  await expect(future).not.toHaveAttribute('aria-label', /pressed:/);
  await expect(future.locator('.sp')).toHaveCount(0);
  await expect(future.locator('.cell__hint')).toHaveCount(1);
});

test('field guide: counts found leaves, filters by chapter, ghosts are not openable', async ({ page }) => {
  await page.goto('/steady/?demo=1#/journey');
  await page.waitForSelector('.guide');
  await expect(page.getByTestId('guide-count')).toHaveText(/^\d+ of 49 found$/);
  await expect(page.locator('.guide-link')).toHaveText(/^Field guide · \d+ of 49$/);
  await expect(page.locator('.gcard')).toHaveCount(49);
  await page.locator('.guide__filters').getByRole('button', { name: 'Bloom' }).click();
  await expect(page.locator('.gcard')).toHaveCount(6);
  await expect(page.locator('.gcard[data-found="0"]').first()).toBeDisabled();
  await page.locator('.guide__filters').getByRole('button', { name: 'Very rare' }).click();
  await expect(page.locator('.gcard')).toHaveCount(10);
  await page.locator('.guide__filters').getByRole('button', { name: 'Just ours' }).click();
  await expect(page.locator('.gcard')).toHaveCount(9);
  await expect(page.locator('.gcard[data-found="1"]')).toHaveCount(3); // lily, mallathon, spacers by day 38
  await expect(page.getByTestId('guide-footer')).toContainText('proud of you');
  await page.locator('.gcard[data-found="1"]').first().click();
  await expect(page.locator('.spec__note')).toContainText('From Nirsh');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.waitForTimeout(900);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
});

test('journey at day 75 is axe clean and shows five rows of species', async ({ page }) => {
  await page.goto('/steady/?demo=1&day=75#/journey');
  await page.waitForSelector('.herb');
  await expect(page.locator('.cell .sp').first()).toBeVisible();
  await page.waitForTimeout(900); // let the staggered cell fade finish before measuring contrast
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
});
