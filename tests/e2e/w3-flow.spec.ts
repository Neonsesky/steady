import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.use({ viewport: { width: 390, height: 844 } });

const MOCK = 'http://127.0.0.1:4331/';
const KEY = 'steady-test-key-0123456789abcdef';

async function onboard(page: Page) {
  await page.goto('/steady/#/today');
  await expect(page).toHaveURL(/#\/onboarding$/);
  await page.getByTestId('ob-name').fill('Fatima');
  await page.getByTestId('ob-next').click();
  await page.getByTestId('ob-next').click();
  await page.getByRole('button', { name: 'Skip for now' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Open my book' }).click();
  await expect(page).toHaveURL(/#\/today$/);
}

test('flow: onboard, log every habit to a steady day, reload keeps it', async ({ page }) => {
  await onboard(page);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Day 1');
  for (const id of ['move', 'nourish', 'journal']) await page.locator(`[data-habit="${id}"]`).click();
  await expect(page.locator('[data-habit="move"]')).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator('[data-habit="move"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-habit="nourish"]')).toHaveAttribute('aria-pressed', 'true');
});

test('flow: works offline and shows the quiet banner', async ({ page, context }) => {
  await onboard(page);
  await page.reload(); // let the service worker settle
  await context.setOffline(true);
  await expect(page.getByText('Offline', { exact: false }).first()).toBeVisible();
  await page.locator('[data-habit="move"]').click();
  await expect(page.locator('[data-habit="move"]')).toHaveAttribute('aria-pressed', 'true');
  await context.setOffline(false);
});

test('flow: sync round trip against the mock Apps Script', async ({ page, request }) => {
  await request.post(MOCK, { data: JSON.stringify({ key: KEY, action: 'debug.reset' }), headers: { 'Content-Type': 'text/plain' } });
  await onboard(page);
  await page.locator('[data-habit="move"]').click();
  await page.getByRole('link', { name: 'Settings' }).click();
  await page.getByLabel('Web app link').fill(MOCK);
  await page.getByLabel('Key', { exact: true }).fill(KEY);
  await page.getByRole('button', { name: 'Test connection' }).click();
  await expect(page.getByText(/Connected/)).toBeVisible();
  await page.getByRole('button', { name: 'Connect', exact: true }).click();
  await page.getByRole('button', { name: 'Sync now' }).click();
  await expect(page.getByText(/Last synced/)).toBeVisible({ timeout: 10000 });
  const res = await request.post(MOCK, { data: JSON.stringify({ key: KEY, action: 'debug.state' }), headers: { 'Content-Type': 'text/plain' } });
  const body = JSON.stringify(await res.json());
  expect(body).toContain('move');
});

for (const route of ['today', 'journey', 'move', 'progress', 'journal', 'settings']) {
  test(`axe: ${route} has no serious or critical violations`, async ({ page }) => {
    await page.goto(`/steady/?demo=1#/${route}`);
    await expect(page.locator('#main')).toBeVisible();
    await page.waitForTimeout(700);
    const r = await new AxeBuilder({ page }).analyze();
    const bad = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(bad.map((v) => `${v.id}: ${v.nodes[0]?.html.slice(0, 120)}`)).toEqual([]);
  });
}

test('moments: seal sheet opens once and closes with Escape', async ({ page }) => {
  await page.goto('/steady/?demo=1&moment=seal#/today');
  const d = page.getByRole('dialog');
  await expect(d).toBeVisible({ timeout: 5000 });
  await page.keyboard.press('Escape');
  await expect(d).toBeHidden();
});
