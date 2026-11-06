import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.BHMS_E2E_PORT ?? 3000);
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: './e2e/live',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: 'list',
  outputDir: 'test-results/live',
  use: {
    baseURL,
    trace: 'off',
    screenshot: 'off',
    video: 'off',
    ignoreHTTPSErrors: false,
  },
  projects: [
    {
      name: 'live-chromium',
      use: { ...devices['Desktop Edge'], channel: 'msedge' },
    },
  ],
  webServer: {
    command: `yarn dev --host localhost --port ${port} --strictPort`,
    env: {
      VITE_APP_ENABLE_API_MOCKING: 'false',
      VITE_APP_API_URL:
        process.env.BHMS_E2E_API_URL ?? 'https://localhost:7296',
    },
    url: baseURL,
    reuseExistingServer: false,
    timeout: 30000,
  },
});
