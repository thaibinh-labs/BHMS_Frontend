import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.PLAYWRIGHT_STORYBOOK_PORT ?? 6006);

export default defineConfig({
  testDir: './e2e/storybook',
  workers: 1,
  retries: 0,
  reporter: 'list',
  outputDir: 'test-results/storybook',
  use: { baseURL: `http://127.0.0.1:${PORT}` },
  projects: [
    {
      name: 'storybook-chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: `yarn vite preview --outDir storybook-static --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}`,
    timeout: 30000,
    reuseExistingServer: false,
  },
});
