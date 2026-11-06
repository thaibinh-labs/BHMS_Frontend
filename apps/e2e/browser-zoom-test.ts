import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';

import { chromium, type Page } from '@playwright/test';

import { expect, test as base } from './mock-test';

/** A temporary local extension changes real browser zoom, not CSS zoom or pinch scaling. */
export const test = base.extend<{
  browserZoom: { page: Page; zoomTo200Percent: () => Promise<void> };
}>({
  browserZoom: async ({ baseURL }, use) => {
    const tempRoot = resolve(tmpdir());
    const extension = await mkdtemp(join(tempRoot, 'bhms-zoom-test-'));

    if (
      dirname(resolve(extension)) !== tempRoot ||
      !basename(extension).startsWith('bhms-zoom-test-')
    ) {
      throw new Error('Unexpected temporary extension path');
    }

    await writeFile(
      join(extension, 'manifest.json'),
      JSON.stringify({
        manifest_version: 3,
        name: 'BHMS local zoom verification',
        version: '1.0',
        permissions: ['tabs'],
        background: { service_worker: 'background.js' },
      }),
    );
    await writeFile(
      join(extension, 'background.js'),
      'chrome.runtime.onInstalled.addListener(() => {});',
    );
    const context = await chromium.launchPersistentContext('', {
      // Windows uses installed Edge; the downloaded full Chromium cannot launch on this host.
      channel: process.platform === 'win32' ? 'msedge' : 'chromium',
      headless: true,
      baseURL,
      args: [
        `--disable-extensions-except=${extension}`,
        `--load-extension=${extension}`,
      ],
    });

    try {
      const worker =
        context.serviceWorkers()[0] ??
        (await context.waitForEvent('serviceworker'));
      const page = await context.newPage();
      await page.route('https://rsms.me/**', (route) => route.abort());
      await page.addInitScript(() => {
        if (!localStorage.getItem('bhms.ui.language'))
          localStorage.setItem('bhms.ui.language', 'vi');
      });
      await use({
        page,
        zoomTo200Percent: async () => {
          const zoom = await worker.evaluate(`(async () => {
            const tabs = await chrome.tabs.query({});
            const tab = tabs.find((item) => item.url?.startsWith('http://127.0.0.1:'));
            if (!tab) throw new Error('Local test tab is missing');
            await chrome.tabs.setZoom(tab.id, 2);
            return chrome.tabs.getZoom(tab.id);
          })()`);
          expect(zoom).toBe(2);
        },
      });
    } finally {
      await context.close();
      await rm(extension, { recursive: true, force: true });
    }
  },
});
