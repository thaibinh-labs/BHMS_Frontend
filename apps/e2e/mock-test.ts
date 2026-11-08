import { test as base } from '@playwright/test';

export { expect, type Page } from '@playwright/test';

/** Tags one viewport of a repeated test for the per-PR smoke run (`--grep @smoke`). */
export const smokeAt = (width: number, smokeWidth: number) =>
  width === smokeWidth ? ['@smoke'] : [];

export const test = base.extend({
  page: async ({ page }, use) => {
    await page.addInitScript(() => {
      if (!localStorage.getItem('bhms.ui.language'))
        localStorage.setItem('bhms.ui.language', 'vi');
    });
    await use(page);
  },
});
