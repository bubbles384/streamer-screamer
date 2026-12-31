import { defineConfig, devices } from '@playwright/test';

// Set E2E_PORT when two checkouts run tests at once, so neither tests the other's code.
const port = process.env.E2E_PORT ?? '4173';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: 'retain-on-failure',
    ...devices['Desktop Chrome'],
    // Software rendering is about 20 times slower, so use the GPU on a Mac.
    ...(process.platform === 'darwin' ? { channel: 'chromium', launchOptions: { args: ['--use-angle=metal', '--ignore-gpu-blocklist'] } } : {}),
  },
  webServer: {
    command: `npm run dev -- --host 127.0.0.1 --port ${port} --bypass-lock`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
