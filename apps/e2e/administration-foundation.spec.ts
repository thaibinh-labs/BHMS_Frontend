import { expect, test, type Page } from './mock-test';

const signIn = async (page: Page, path: string, account = 'owner') => {
  await page.goto(path);
  await page.getByLabel('Email', { exact: true }).fill(`${account}@local`);
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
};

const navigation = async (page: Page) => {
  const menu = page.getByRole('button', { name: 'Mở điều hướng' });
  if (await menu.isVisible()) await menu.click();

  return page.getByRole('navigation', { name: 'Điều hướng chính' });
};

for (const width of [375, 768, 1440]) {
  test(`Users global scope and Audit availability at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    const properties: string[] = [];
    const audit: string[] = [];
    page.on('request', (request) => {
      const path = new URL(request.url()).pathname;
      if (path.startsWith('/api/v1/properties')) properties.push(path);
      if (path.startsWith('/api/') && path.includes('/audit')) audit.push(path);
    });
    await signIn(page, '/app/users?propertyId=invalid&q=keep');
    await expect(
      page.getByRole('heading', { name: 'Người dùng', exact: true }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/app\/users\?q=keep&scope=all$/);
    await expect(
      page.getByLabel('Phạm vi: Quản trị toàn hệ thống'),
    ).toBeVisible();
    expect(properties).toHaveLength(0);
    const nav = await navigation(page);
    await expect(
      nav.getByRole('link', { name: 'Người dùng', exact: true }),
    ).toBeVisible();
    await expect(
      nav.getByRole('link', { name: 'Phân quyền', exact: true }),
    ).toBeVisible();
    await nav.getByRole('link', { name: 'Nhật ký', exact: true }).click();
    await expect(
      page.getByRole('table', { name: 'Lịch sử thao tác' }),
    ).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(audit.length).toBeGreaterThan(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: testInfo.outputPath(`audit-${width}.png`),
      fullPage: true,
    });
    await (await navigation(page))
      .getByRole('link', { name: 'Người dùng', exact: true })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Người dùng', exact: true }),
    ).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.screenshot({
      path: testInfo.outputPath(`users-${width}.png`),
      fullPage: true,
    });

    await expect(
      page.getByRole('heading', { name: 'Người dùng', exact: true }),
    ).toBeVisible();
  });
}

// Match the existing role-editor check: browser zoom reduces the CSS viewport;
// CSS zoom does not update responsive media queries and is not equivalent.
test('Users reflows without horizontal scroll at 200% zoom of a 1440px screen', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page, '/app/users?scope=all');
  await expect(
    page.getByRole('heading', { name: 'Người dùng', exact: true }),
  ).toBeVisible();
  await page.setViewportSize({ width: 720, height: 450 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath('users-200-percent-reflow.png'),
    fullPage: true,
  });
});

test('Property delegate is denied all global Users entry paths', async ({
  page,
}) => {
  for (const path of [
    '/app/users',
    '/app/users/new',
    '/app/users/00000000-0000-4000-8000-000000000002',
  ]) {
    await signIn(page, path, 'delegate');
    await expect(
      page.getByRole('heading', {
        name: 'Không có quyền truy cập',
        exact: true,
      }),
    ).toBeVisible();
    const nav = await navigation(page);
    await expect(
      nav.getByRole('link', { name: 'Người dùng', exact: true }),
    ).toHaveCount(0);
  }
});

test('clean Access detail changes scope without discard and drops list return state', async ({
  page,
}) => {
  await signIn(
    page,
    '/app/access/roles/20000000-0000-4000-8000-000000000004?propertyId=10000000-0000-4000-8000-000000000001&returnTo=%2Fapp%2Faccess%3FpropertyId%3D10000000-0000-4000-8000-000000000001%26tab%3Droles',
  );
  await expect(page.getByLabel('Tên vai trò')).toHaveValue('Tra cứu khu trọ');
  await page.getByRole('combobox', { name: /Phạm vi khu trọ:/ }).click();
  await page
    .getByRole('option', { name: 'Tất cả khu trọ', exact: true })
    .click();
  await expect(page).toHaveURL(/\/app\/access\?scope=all$/);
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
});
