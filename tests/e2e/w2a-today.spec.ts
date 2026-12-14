import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.use({ viewport: { width: 390, height: 844 } });

test('Today: shows the day title, ring and habits, and logging works with undo', async ({ page }) => {
  await page.goto('/steady/?demo=1#/today');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Day 38');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Strength');
  const steps = page.locator('[data-habit="steps"]');
  await expect(steps).toHaveAttribute('aria-pressed', 'false');
  await steps.click(); // one tap = full
  await expect(steps).toHaveAttribute('aria-pressed', 'true');
  const toast = page.getByRole('status').filter({ hasText: 'Steps' });
  await expect(toast).toBeVisible();
  await toast.getByRole('button', { name: 'Undo' }).click();
  await expect(steps).toHaveAttribute('aria-pressed', 'false');
});

test('Today: habit sheet saves a value and closes with Escape', async ({ page }) => {
  await page.goto('/steady/?demo=1#/today');
  await page.locator('[data-more="steps"]').click();
  const dialog = page.getByRole('dialog', { name: 'Steps' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: '8,000' }).click();
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('[data-habit="steps"] .habit__sub')).toContainText('8,000 steps of 10,000 steps');
  await page.locator('[data-more="water"]').click();
  await expect(page.getByRole('dialog', { name: 'Water' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('Today: gentle day switch shows reasons', async ({ page }) => {
  await page.goto('/steady/?demo=1#/today');
  const sw = page.getByRole('switch', { name: /gentle/i });
  await sw.click();
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('button', { name: 'Travelling' })).toBeVisible();
});

test('Today: day 76 shows the finished state', async ({ page }) => {
  await page.goto('/steady/?demo=1&day=76#/today');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('.finished')).toBeVisible();
});

test('Shell: tab navigation and no axe violations on Today', async ({ page }) => {
  await page.goto('/steady/?demo=1#/today');
  await page.locator('nav.tabbar').getByRole('link', { name: 'Journey' }).click();
  await expect(page).toHaveURL(/#\/journey$/);
  await page.locator('nav.tabbar').getByRole('link', { name: 'Today' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Day 38');
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes[0]?.html.slice(0, 80)}`)).toEqual([]);
});

test('Shell: wide screens get the side rail instead of the tab bar', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/steady/?demo=1#/today');
  await expect(page.locator('aside.rail')).toBeVisible();
  await expect(page.locator('nav.tabbar')).toBeHidden();
});
