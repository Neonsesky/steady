import { expect, test } from '@playwright/test';

const URL = (hash: string) => `http://127.0.0.1:4323/steady/tests/shots/harness.html?demo=1${hash}`;
test.use({ viewport: { width: 390, height: 844 } });

test('Journal: answer autosaves, shows Saved, appears in archive and search', async ({ page }) => {
  await page.goto(URL('#/journal'));
  const answer = page.getByLabel('Your answer');
  await answer.fill('Slow morning, long walk, felt like me.');
  await expect(page.getByText('Saved', { exact: true })).toBeVisible({ timeout: 4000 });
  await page.getByLabel('Good thing 1').fill('Sunlight on the balcony');
  await page.getByRole('radiogroup', { name: 'Mood' }).getByRole('radio', { name: 'Good' }).click();

  await page.getByRole('radio', { name: /archive/i }).or(page.getByRole('tab', { name: /archive/i })).or(page.getByRole('button', { name: /archive/i })).first().click();
  await page.getByRole('searchbox').fill('long walk');
  await page.getByRole('button', { name: /Slow morning/ }).click();
  await expect(page.getByRole('dialog')).toContainText('Slow morning, long walk');
});
