import { expect, test } from '@playwright/test';

test('boots one Phaser canvas and keeps it singular through React StrictMode setup', async ({ page }) => {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });

  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/');
  await expect(page.locator('canvas')).toHaveCount(1);
  await expect(page.getByRole('main', { name: 'Streamer Screamer game' })).toBeVisible();
  await page.waitForTimeout(100);
  await expect(page.locator('canvas')).toHaveCount(1);
  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});

test('shows the minimum viewport message for small windows', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 700 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Window too small' })).toBeVisible();
});

test('explains how to start the game when index.html is opened as a file', async ({ page }) => {
  await page.goto(new URL('../../index.html', import.meta.url).href);
  await expect(page.getByRole('heading', { name: 'Start the game server first' })).toBeVisible();
  await expect(page.getByText('npm start')).toBeVisible();
});
