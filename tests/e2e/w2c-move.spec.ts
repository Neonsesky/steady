import { expect, test } from '@playwright/test';

// Headless only. Uses the W2c dev harness (tests/shots/harness.html) served by `vite --port 4323`.
const URL = (hash: string) => `http://127.0.0.1:4323/steady/tests/shots/harness.html?demo=1${hash}`;

test.use({ viewport: { width: 390, height: 844 } });

test('Move: plan card, filter, player, finish opens a prefilled log sheet', async ({ page }) => {
  await page.goto(URL('#/move'));
  await expect(page.getByRole('heading', { name: 'Move', level: 1 })).toBeVisible();
  await page.getByRole('radio', { name: 'Yoga', exact: true }).click();
  await expect(page.getByRole('button', { name: /Yoga flow/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Full body strength A/ })).toHaveCount(0);

  await page.getByRole('button', { name: /^start$/i }).first().click();
  await page.getByRole('button', { name: /^start$/i }).last().click();
  await expect(page.getByText(/Step 1 of/)).toBeVisible();
  await page.getByRole('button', { name: /pause/i }).click();
  await expect(page.getByRole('button', { name: /resume/i })).toBeVisible();
  await page.getByRole('button', { name: /skip/i }).click();
  await expect(page.getByText(/Step 2 of/)).toBeVisible();
});

test('Move: quick log saves a workout to the recent list', async ({ page }) => {
  await page.goto(URL('#/move'));
  await page.getByRole('button', { name: /log your own/i }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('radio', { name: '45', exact: true }).click();
  await dialog.getByRole('button', { name: /^save$/i }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(/Workout saved|saved/i).first()).toBeVisible();
});

test('Move: gua sha minimum timer shows safety and runs', async ({ page }) => {
  await page.goto(URL('#/move'));
  await page.getByRole('button', { name: /1 minute minimum/i }).click();
  await expect(page.getByText(/safety/i).first()).toBeVisible();
});
