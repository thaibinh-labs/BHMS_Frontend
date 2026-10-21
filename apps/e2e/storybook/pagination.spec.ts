import { expect, test } from '@playwright/test';

for (const width of [375, 1280]) {
  test(`pagination retains current page and keyboard navigation at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route('https://rsms.me/**', (route) => route.abort());
    await page.goto(
      '/iframe.html?id=data-display-datatable--pagination-boundaries&viewMode=story',
    );
    const navigation = page.getByRole('navigation', {
      name: 'Phân trang danh sách',
    });
    const current = navigation.locator('[aria-current="page"]');
    await expect(current).toHaveCount(1);
    await expect(current).toHaveText('1');
    await expect(
      navigation.getByRole('link', { name: /^Trang \d+$/ }),
    ).toHaveText(['1', '2', '3', '4', '10']);
    await navigation
      .getByRole('link', { name: 'Trang 4', exact: true })
      .click();
    await navigation
      .getByRole('link', { name: 'Trang 5', exact: true })
      .click();
    await expect(current).toHaveText('5');
    await expect(
      navigation.getByRole('link', { name: /^Trang \d+$/ }),
    ).toHaveText(['1', '4', '5', '6', '10']);
    await expect(
      page.getByRole('table', { name: 'Danh sách phân trang' }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
      await page.screenshot({
        path: `test-results/storybook/pagination-${width}.png`,
        fullPage: true,
      });
    await navigation
      .getByRole('link', { name: 'Trang 10', exact: true })
      .click();
    await expect(current).toHaveText('10');
    await expect(
      navigation.getByRole('link', { name: /^Trang \d+$/ }),
    ).toHaveText(['1', '7', '8', '9', '10']);
    await expect(
      navigation.getByRole('link', { name: 'Trang sau' }),
    ).toHaveAttribute('aria-disabled', 'true');
    const before = page.url();
    const previous = navigation.getByRole('link', { name: 'Trang trước' });
    await previous.focus();
    await previous.press('Enter');
    await expect(current).toHaveText('9');
    await expect(previous).toBeFocused();
    expect(page.url()).toBe(before);
  });
}
