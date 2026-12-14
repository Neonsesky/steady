import { expect, test } from '@playwright/test';

const URL = (hash: string) => `http://127.0.0.1:4323/steady/tests/shots/harness.html?demo=1${hash}`;
test.use({ viewport: { width: 390, height: 844 } });

test('Settings: training days, theme, habit add and reorder, start date warning', async ({ page }) => {
  await page.goto(URL('#/settings'));
  await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible();

  const sat = page.getByRole('button', { name: 'Sat', exact: true });
  await sat.click();
  await expect(sat).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('radio', { name: 'Dark' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await page.getByRole('button', { name: /move sleep down/i }).click();
  await page.getByRole('button', { name: /add a habit/i }).click();
  const d = page.getByRole('dialog');
  await d.getByLabel('Name').fill('Stretch');
  await d.getByRole('button', { name: /^save$/i }).click();
  await expect(page.getByRole('button', { name: 'Edit Stretch' })).toBeVisible();

  await page.locator('#s-start').fill('2026-06-01');
  await page.locator('#s-start').dispatchEvent('change');
  await expect(page.getByRole('dialog')).toContainText(/shift/i);
});

test('Settings: CSV export then import shows a preview count', async ({ page }) => {
  await page.goto(URL('#/settings'));
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /export/i }).click()]);
  const path = await dl.path();
  await page.getByTestId('import-file').setInputFiles(path!);
  await expect(page.getByRole('dialog')).toContainText(/rows found/);
});
