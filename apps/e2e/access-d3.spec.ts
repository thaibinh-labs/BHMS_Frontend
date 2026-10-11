import { expect, test, type Page } from '@playwright/test';

const P = '10000000-0000-4000-8000-000000000001';
const manager = '00000000-0000-4000-8000-000000000002';
const ownerRole = '20000000-0000-4000-8000-000000000001';
const signIn = async (page: Page, path: string) => {
  await page.goto(path);
  await page.getByLabel('Email', { exact: true }).fill('owner@local');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
};

test('protected Owner is read-only even when its form is submitted directly', async ({
  page,
}) => {
  let writes = 0;
  page.on('request', (request) => {
    if (request.method() === 'PUT') writes++;
  });
  await signIn(page, `/app/access/roles/${ownerRole}?scope=all`);
  await expect(
    page.getByText(/Vai trò Owner được bảo vệ chỉ được xem/),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lưu thay đổi' })).toHaveCount(
    0,
  );
  await expect(
    page.getByRole('checkbox', { name: /tenant\.manage/ }),
  ).toBeDisabled();
  await page
    .getByRole('form', { name: 'Chỉnh sửa vai trò' })
    .evaluate((form) => (form as HTMLFormElement).requestSubmit());
  expect(writes).toBe(0);
});

test('global assignment validation is inline, focuses its Property picker and sends no writes or notifications', async ({
  page,
}) => {
  let writes = 0;
  page.on('request', (request) => {
    if (request.method() === 'PUT') writes++;
  });
  await signIn(page, `/app/access/users/${manager}?scope=all`);
  await expect(
    page.getByRole('checkbox', { name: 'Owner toàn hệ thống' }),
  ).toBeEnabled();
  await page.getByRole('button', { name: 'Thêm khu trọ' }).click();
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  const property = page.locator('[id="field-assignments.2.propertyId"]');
  await expect(property).toHaveAttribute('aria-invalid', 'true');
  await expect(property).toBeFocused();
  await expect(page.locator('[data-notification-id]')).toHaveCount(0);
  await expect(page.getByText('Kiểm tra thông tin trước khi lưu')).toHaveCount(
    0,
  );
  expect(writes).toBe(0);
});

test('empty-capability role creation sends only the released fields and handles 200', async ({
  page,
}) => {
  await signIn(page, `/app/access/roles/new?propertyId=${P}`);
  await expect(
    page.getByRole('button', { name: 'Tạo vai trò', exact: true }),
  ).toBeEnabled();
  await page.getByLabel('Tên vai trò', { exact: true }).fill('Vai trò rỗng D3');
  const sent = page.waitForRequest(
    (request) =>
      request.method() === 'POST' &&
      request.url().endsWith(`/properties/${P}/roles`),
  );
  await page.getByRole('button', { name: 'Tạo vai trò', exact: true }).click();
  expect((await sent).postDataJSON()).toEqual({
    name: 'Vai trò rỗng D3',
    capabilities: [],
  });
  await expect(page).toHaveURL(/access\/roles\/[a-f\d-]+\?propertyId=/);
  await expect(page.getByLabel('Tên vai trò', { exact: true })).toHaveValue(
    'Vai trò rỗng D3',
  );
});

test('role filters remain local and survive editor return', async ({
  page,
}) => {
  await signIn(page, `/app/access?propertyId=${P}&tab=roles`);
  await page.getByLabel('Tìm vai trò', { exact: true }).fill('Tra cứu');
  await page
    .getByRole('combobox', { name: 'Trạng thái vai trò', exact: true })
    .click();
  await page.getByRole('option', { name: 'Hoạt động', exact: true }).click();
  const table = page.getByRole('table', { name: 'Danh sách vai trò' });
  await expect(table.getByText('Manager', { exact: true })).toHaveCount(0);
  await table
    .getByRole('link', { name: 'Xem vai trò Tra cứu khu trọ' })
    .click();
  await page.getByRole('link', { name: 'Quay lại danh sách' }).click();
  await expect(page.getByLabel('Tìm vai trò', { exact: true })).toHaveValue(
    'Tra cứu',
  );
  await expect(
    page.getByRole('combobox', { name: 'Trạng thái vai trò', exact: true }),
  ).toHaveText('Hoạt động');
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const input = await page
      .getByLabel('Tìm vai trò', { exact: true })
      .boundingBox();
    const dropdown = await page
      .getByRole('combobox', { name: 'Trạng thái vai trò', exact: true })
      .boundingBox();
    expect(input).not.toBeNull();
    expect(dropdown).not.toBeNull();
    expect(Math.abs(input!.y - dropdown!.y)).toBeLessThanOrEqual(1);
    expect(input!.x + input!.width).toBeLessThan(dropdown!.x);
    expect(dropdown!.x + dropdown!.width).toBeLessThanOrEqual(width);
  }
});
