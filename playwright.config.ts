import { defineConfig, devices } from '@playwright/test';

// Headless only. Never run with --headed (the Mac is in use).
const PORT = 4310;
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: `http://127.0.0.1:${PORT}/steady/`, headless: true },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], headless: true } }],
  webServer: [
    {
      command: `npx vite build && npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
      url: `http://127.0.0.1:${PORT}/steady/`,
      reuseExistingServer: false,
      timeout: 120000,
    },
    {
      // The in-memory Apps Script stand-in for the sync round trip.
      command: 'node apps-script/mock-server.mjs',
      url: 'http://127.0.0.1:4331/',
      env: { MOCK_PORT: '4331', APP_KEY: 'steady-test-key-0123456789abcdef' },
      reuseExistingServer: false,
    },
  ],
});
