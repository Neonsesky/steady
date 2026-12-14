import { defineConfig } from '@playwright/test';

// Headless only. Never run with --headed (the Mac is in use). Needs `npx vite --port 4323 --host 127.0.0.1`.
export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: /w2c-.*\.spec\.ts/,
  fullyParallel: false,
  workers: 1,
  reporter: 'line',
  use: { headless: true },
});
