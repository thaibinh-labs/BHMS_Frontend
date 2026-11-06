import { test as base } from '@playwright/test';

export { expect, type Page } from '@playwright/test';

/** Mock acceptance must not depend on the external font provider being available. */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route('https://rsms.me/**', (route) => route.abort());
    await page.addInitScript(() => {
      if (!localStorage.getItem('bhms.ui.language'))
        localStorage.setItem('bhms.ui.language', 'vi');
    });
    await use(page);
  },
});
