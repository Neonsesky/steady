import { defineConfig, devices } from '@playwright/test';

// W2b specs run against the dev harness (src/screens/Progress/harness) on 4322 until W3 mounts the screens in the app shell.
// Start it first: npx vite --host 127.0.0.1 --port 4322   Run: npx playwright test -c tests/e2e/w2b.config.ts
export default defineConfig({
  testDir: '.',
  testMatch: /w2b-.*\.spec\.ts/,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4322/steady/src/screens/Progress/harness/', headless: true },
  projects: [{ name: 'chromium', use: { ...devices['Pixel 7'], headless: true } }],
});
