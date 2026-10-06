import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.PLAYWRIGHT_PORT ?? 3000);

export default defineConfig({
  testDir: './e2e',
  testIgnore: ['**/live/**', '**/storybook/**'],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Edge'], channel: 'msedge' },
    },
  ],
  webServer: {
    command: `yarn dev --host 127.0.0.1 --port ${PORT} --strictPort`,
    env: { VITE_APP_ENABLE_API_MOCKING: 'true' },
    timeout: 30 * 1000,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
  },
});
