import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e/storybook',
  workers: 1,
  retries: 0,
  reporter: 'list',
  outputDir: 'test-results/storybook',
  use: { baseURL: 'http://127.0.0.1:6006' },
  projects: [
    {
      name: 'storybook-chromium',
      use: { ...devices['Desktop Edge'], channel: 'msedge' },
    },
  ],
  webServer: {
    command:
      'yarn vite preview --outDir storybook-static --host 127.0.0.1 --port 6006 --strictPort',
    url: 'http://127.0.0.1:6006',
    timeout: 30000,
    reuseExistingServer: false,
  },
});
