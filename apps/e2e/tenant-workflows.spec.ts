import { expect, test, type Page } from './mock-test';

const P = '10000000-0000-4000-8000-000000000001';
const list = `/app/tenants?propertyId=${P}`;

const signIn = async (page: Page, account: string) => {
  await page.goto(list);
  await page.getByLabel('Email', { exact: true }).fill(`${account}@local`);
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
};

test(
  'owner creates a Tenant, finds it by name and opens its profile',
  { tag: ['@smoke'] },
  async ({ page }) => {
    const searchUrls: string[] = [];
    page.on('request', (request) => {
      if (request.url().includes('/tenants/search'))
        searchUrls.push(request.url());
    });
    await signIn(page, 'owner');
    const table = page.getByRole('table', { name: 'Danh sách người thuê' });
    await expect(table.getByText('Nguyễn Văn An')).toBeVisible();

    await page.getByRole('link', { name: 'Tạo người thuê' }).click();
    await expect(page).toHaveURL(/\/app\/tenants\/new\?/);
    await page.getByLabel('Họ và tên', { exact: true }).fill('Đỗ Thị Hạnh');
    await page
      .getByLabel('Số điện thoại', { exact: true })
      .fill('0987 111 222');
    await page.getByRole('combobox', { name: 'Loại giấy tờ' }).click();
    await page.getByRole('option', { name: 'CCCD', exact: true }).click();
    await page.getByLabel('Số giấy tờ', { exact: true }).fill('001200000999');
    await page.getByRole('button', { name: 'Tạo người thuê' }).click();

    // Create returns only the id; the profile comes from the detail route.
    await expect(
      page.getByRole('heading', { level: 1, name: 'Đỗ Thị Hạnh' }),
    ).toBeAttached();
    await expect(page).toHaveURL(
      new RegExp(`/app/tenants/[\\da-f-]{36}\\?propertyId=${P}$`),
    );
    await expect(page.getByText('•••• 0999')).toBeVisible();
    await page.getByRole('button', { name: 'Hiện số giấy tờ' }).click();
    await expect(page.getByText('001200000999')).toBeVisible();

    await page.getByRole('link', { name: 'Quay lại danh sách' }).click();
    await page.getByLabel('Họ và tên', { exact: true }).fill('do thi hanh');
    await page.getByRole('button', { name: 'Tìm kiếm', exact: true }).click();
    await expect(table.getByRole('row')).toHaveCount(2);
    // Criteria travel in the POST body only.
    await expect(page).toHaveURL(new RegExp(`/app/tenants\\?propertyId=${P}$`));
    expect(searchUrls.length).toBeGreaterThan(0);
    for (const url of searchUrls) expect(new URL(url).search).toBe('');

    await table.getByRole('link', { name: 'Đỗ Thị Hạnh', exact: true }).click();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Đỗ Thị Hạnh' }),
    ).toBeAttached();
    await expect(
      page.getByRole('link', { name: '0987 111 222' }),
    ).toBeVisible();
    await expect(
      page.getByRole('main').getByRole('heading', { level: 2 }),
    ).toHaveText([
      'Liên hệ',
      'Liên hệ khẩn cấp',
      'Thông tin cá nhân',
      'Giấy tờ tùy thân',
      'Tệp giấy tờ',
      'Ghi chú',
    ]);
  },
);

test('an account without tenant.read gets the forbidden state', async ({
  page,
}) => {
  await signIn(page, 'cashier');

  await expect(page.getByText('Không có quyền truy cập')).toBeVisible();
  await expect(page.getByRole('search')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Tạo người thuê' })).toHaveCount(
    0,
  );
});
