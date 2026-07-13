import { defineConfig, devices } from '@playwright/test';

const E2E_PORT = 4174;
const E2E_URL = `http://127.0.0.1:${E2E_PORT}`;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  retries: 0,
  timeout: 30_000,
  outputDir: './test-results',
  use: {
    baseURL: E2E_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: `python3 -m http.server ${E2E_PORT} --bind 127.0.0.1`,
    url: E2E_URL,
    reuseExistingServer: false,
    timeout: 10_000,
  },
});
