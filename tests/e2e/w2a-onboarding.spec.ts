import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.use({ viewport: { width: 390, height: 844 } });

test('Onboarding: five steps end with the first letter, then Today', async ({ page }) => {
  await page.goto('/steady/#/today');
  await expect(page).toHaveURL(/#\/onboarding$/); // a new book is sent to onboarding
  const next = page.getByTestId('ob-next');
  await expect(next).toBeDisabled(); // needs a name
  await page.getByTestId('ob-name').fill('Fatima');
  await next.click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Choose your habits');
  await next.click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your training days');
  await expect(page.getByRole('button', { name: 'Skip for now' })).toBeVisible();
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
  await page.getByRole('button', { name: 'Mon' }).click();
  await next.click();
  await page.getByRole('textbox').fill('To feel strong');
  await next.click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Where should your book live?');
  await next.click(); // Open my book
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Open my book' }).click();
  await expect(page).toHaveURL(/#\/today$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Day 1');
});

test('Onboarding: skip after step 2 finishes setup', async ({ page }) => {
  await page.goto('/steady/#/onboarding');
  await page.getByTestId('ob-name').fill('Fatima');
  await page.getByTestId('ob-next').click();
  await page.getByTestId('ob-next').click();
  await page.getByRole('button', { name: 'Skip for now' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
});
