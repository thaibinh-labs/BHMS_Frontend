import AxeBuilder from '@axe-core/playwright';

import { expect, smokeAt, test, type Page } from './mock-test';

const signIn = async (page: Page, path = '/app', account = 'owner') => {
  await page.goto(path);
  await page.getByLabel('Email', { exact: true }).fill(`${account}@local`);
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
};

const blocking = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).analyze();

  return violations
    .filter(({ impact }) => impact === 'serious' || impact === 'critical')
    .map(({ id, nodes }) => ({
      id,
      targets: nodes.map((node) => node.target.join(' ')),
    }));
};

const noPageScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

const settled = async (page: Page) => {
  await expect(
    page.getByRole('group', { name: 'Tỷ lệ lấp đầy' }),
  ).toContainText('68,8%');
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
};

test('the dashboard shows the final figures and every region', async ({
  page,
}) => {
  await signIn(page);
  await settled(page);

  for (const name of [
    'Thực thu',
    'Còn phải thu',
    'Hợp đồng còn hiệu lực',
    'Tiền cọc đang giữ',
  ])
    await expect(page.getByRole('group', { name })).toBeVisible();
  for (const name of [
    'Doanh thu 6 tháng gần nhất',
    'Tình trạng phòng',
    'Nợ quá hạn',
    'Việc cần làm',
  ])
    await expect(page.getByRole('heading', { name })).toBeVisible();
});

test('a Cashier sees the financial regions only', async ({ page }) => {
  await signIn(page, '/app', 'cashier');

  await expect(page.getByRole('group', { name: 'Còn phải thu' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Tỷ lệ lấp đầy' })).toHaveCount(
    0,
  );
  await expect(
    page.getByRole('heading', { name: 'Tình trạng phòng' }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('heading', { name: 'Doanh thu 6 tháng gần nhất' }),
  ).toBeVisible();
});

test('reduced motion shows final values at once and runs no animation', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await signIn(page);
  await settled(page);

  expect(
    await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter((animation) => animation instanceof CSSAnimation).length,
    ),
  ).toBe(0);
});

test('a drilldown keeps the filters and goes back to the dashboard', async ({
  page,
}) => {
  await signIn(page, '/app?period=last-month');
  await settled(page);

  await page.getByRole('link', { name: /hợp đồng sắp hết hạn/ }).click();
  await expect(page).toHaveURL(
    /\/app\/reports\/contracts\?.*period=last-month/,
  );
  await expect(page).toHaveURL(/endingSoon=true/);
  await expect(
    page.getByRole('table', { name: 'Danh sách hợp đồng' }),
  ).toBeVisible();

  await page
    .getByRole('navigation', { name: 'Đường dẫn trang' })
    .getByRole('link', { name: 'Tổng quan và báo cáo' })
    .click();
  await expect(page).toHaveURL(/\/app\?.*period=last-month/);

  await page.goBack();
  await expect(page).toHaveURL(/reports\/contracts/);
});

test('the tiles, links and search are reachable by keyboard', async ({
  page,
}) => {
  await signIn(page);
  await settled(page);

  await page.locator('body').click({ position: { x: 5, y: 300 } });
  await page.keyboard.press('/');
  await expect(page.getByRole('searchbox', { name: 'Tìm kiếm' })).toBeFocused();
  await page.keyboard.press('Escape');

  const link = page.getByRole('link', { name: /hợp đồng sắp hết hạn/ });
  await link.focus();
  await expect(link).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/reports\/contracts/);
});

test('search groups results and opens the detail page', async ({ page }) => {
  await signIn(page);
  await settled(page);

  await page.getByRole('searchbox', { name: 'Tìm kiếm' }).fill('A101');
  const rooms = page.getByRole('region', { name: 'Phòng' });
  await expect(rooms).toBeVisible();
  expect(await blocking(page)).toEqual([]);

  await rooms.getByRole('link', { name: /A101/ }).click();
  await expect(page).toHaveURL(/\/app\/properties\/.+\/rooms\/.+/);
});

test('the dashboard and a drilldown have no serious accessibility violations', async ({
  page,
}) => {
  await signIn(page);
  await settled(page);
  expect(await blocking(page)).toEqual([]);

  await page.getByRole('link', { name: /Nợ quá hạn trên 30 ngày/ }).click();
  await expect(
    page.getByRole('table', { name: 'Danh sách hóa đơn còn nợ' }),
  ).toBeVisible();
  expect(await blocking(page)).toEqual([]);
});

test('the table view of a chart lists the same amounts as the server sent', async ({
  page,
}) => {
  const series = page.waitForResponse(
    (response) =>
      response.url().includes('/reports/financial/revenue-series') &&
      response.ok(),
  );
  await signIn(page);
  const body = (await (await series).json()) as {
    months: { revenue: { net: string }; invoiced: string }[];
  };
  await settled(page);

  const frame = page
    .locator('section', {
      has: page.getByRole('heading', { name: 'Doanh thu 6 tháng gần nhất' }),
    })
    .first();
  await frame.getByRole('button', { name: /dạng bảng/ }).click();
  const cells = await frame.getByRole('cell').allInnerTexts();
  const digits = cells.map((cell) => cell.replace(/\D/g, ''));

  for (const month of body.months) {
    expect(digits).toContain(String(month.invoiced));
    expect(digits).toContain(String(month.revenue.net));
  }
});

for (const width of [1440, 768, 390]) {
  test(
    `the dashboard and a drilldown do not scroll the page sideways at ${width}px`,
    { tag: smokeAt(width, 1440) },
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await signIn(page);
      await settled(page);
      expect(await noPageScroll(page)).toBe(true);

      await page.getByRole('link', { name: /khoản thu chưa phân bổ/ }).click();
      await expect(
        page.getByRole('table', { name: 'Danh sách khoản thu' }),
      ).toBeVisible();
      expect(await noPageScroll(page)).toBe(true);
    },
  );
}
