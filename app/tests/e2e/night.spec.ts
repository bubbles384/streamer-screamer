import { expect, test } from '@playwright/test';

test('content note leads to a playable night with HUD and streamer feed', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Before you enter' })).toBeVisible();
  await page.getByRole('button', { name: 'I understand' }).click();
  await page.getByRole('button', { name: 'Start night' }).click();

  await expect(page.getByText('LIVE', { exact: true })).toBeVisible();
  await expect(page.getByRole('meter', { name: 'Dread' })).toBeVisible();
  await expect(page.getByRole('meter', { name: 'Suspicion' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Streamer feed' })).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(1);
});

test('an anchor ability changes the simulation and room clicks start a drift', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/');
  await page.getByRole('button', { name: 'I understand' }).click();
  await page.getByRole('button', { name: 'Start night' }).click();
  await expect(page.getByText(/Drift to the Landing/)).toBeVisible();

  await page.getByRole('button', { name: /Nudge/ }).click();
  await page.locator('canvas').click({ position: { x: 540, y: 190 } });
  await expect.poll(async () => Number(await page.getByRole('meter', { name: 'Dread' }).getAttribute('aria-valuenow'))).toBeGreaterThan(0);
  await page.locator('canvas').click({ position: { x: 800, y: 200 } });
  await expect(page.getByText(/Hush · Studio · drifting to Landing/)).toBeVisible();
});

test('pause and comfort settings return to the night', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/');
  await page.getByRole('button', { name: 'I understand' }).click();
  await page.getByRole('button', { name: 'Start night' }).click();
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByRole('heading', { name: 'Take a breath' })).toBeVisible();
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await page.getByLabel('Reduced flashing').check();
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: 'Resume night' }).click();
  await expect(page.getByText('LIVE', { exact: true })).toBeVisible();
});
