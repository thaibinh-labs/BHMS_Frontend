import { expect, test } from '@playwright/test';

test('read-first account reference uses facts and one heading at narrow width', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(
    '/iframe.html?id=users-account-detail--read-first&viewMode=story',
  );
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(page.locator('dl')).toContainText('synthetic@example.test');
  await expect(page.locator('input')).toHaveCount(0);
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    )
    .toBe(true);
  await page.screenshot({
    path: info.outputPath('users-read-first.png'),
    fullPage: true,
  });
});
