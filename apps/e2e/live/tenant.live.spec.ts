import { expect, test, type Page } from '@playwright/test';

/**
 * Checkpoint 3.1 against the real API: create, search, detail.
 * 3.1 has no deactivate or delete route, so each run leaves one Tenant in the
 * isolated dataset. Its name carries the run time, so runs don't collide.
 */
const required = [
  'BHMS_E2E_DATASET',
  'BHMS_E2E_OWNER_EMAIL',
  'BHMS_E2E_OWNER_PASSWORD',
  'BHMS_E2E_PROPERTY_ID',
];

const missing = required.filter((name) => !process.env[name]);

const ready =
  missing.length === 0 && process.env.BHMS_E2E_DATASET === 'preprovisioned';

const propertyId = process.env.BHMS_E2E_PROPERTY_ID ?? '';
const list = `/app/tenants?propertyId=${propertyId}`;

const signIn = async (page: Page) => {
  await page.goto(list);
  await page
    .getByLabel('Email', { exact: true })
    .fill(process.env.BHMS_E2E_OWNER_EMAIL!);
  await page
    .getByLabel('Mật khẩu', { exact: true })
    .fill(process.env.BHMS_E2E_OWNER_PASSWORD!);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('search')).toBeVisible();
  await expect(page.getByText('Dữ liệu mô phỏng', { exact: true })).toHaveCount(
    0,
  );
};

test('Tenant live prerequisites and runtime contract are explicit', async ({
  request,
}) => {
  expect(
    missing,
    'Missing environment variable names; live Tenant acceptance is blocked.',
  ).toEqual([]);
  expect(process.env.BHMS_E2E_DATASET).toBe('preprovisioned');
  const response = await request.get(
    `${process.env.BHMS_E2E_API_URL ?? 'https://localhost:7296'}/openapi/v1.json`,
  );
  expect(
    response.ok(),
    'A trusted, reachable runtime OpenAPI is required.',
  ).toBe(true);
  const spec = await response.json();
  const base = '/api/v1/properties/{propertyId}/tenants';
  expect(spec.paths[base]?.post).toBeTruthy();
  expect(spec.paths[`${base}/search`]?.post).toBeTruthy();
  expect(spec.paths[`${base}/{tenantId}`]?.get).toBeTruthy();
});

test.describe('Authenticated isolated Tenant acceptance', () => {
  test.skip(
    !ready,
    'Use the configured isolated dataset and environment-supplied credentials.',
  );

  test('owner creates a Tenant, finds it by name without accents and opens it', async ({
    page,
  }) => {
    const stamp = Date.now().toString(36).toUpperCase();
    const name = `Kiểm Thử Đặng ${stamp}`;
    const number = `E2E${stamp}`;
    const searches: { url: string; body: string | null }[] = [];
    const creates: (string | undefined)[] = [];
    page.on('request', (request) => {
      if (request.method() !== 'POST' || !request.url().includes('/tenants'))
        return;
      if (request.url().endsWith('/tenants/search'))
        searches.push({ url: request.url(), body: request.postData() });
      else creates.push(request.headers()['idempotency-key']);
    });
    await signIn(page);

    await page.getByRole('link', { name: 'Tạo người thuê' }).click();
    await expect(page).toHaveURL(/\/app\/tenants\/new\?/);
    await page.getByLabel('Họ và tên', { exact: true }).fill(name);
    await page.getByRole('combobox', { name: 'Loại giấy tờ' }).click();
    await page.getByRole('option', { name: 'CCCD', exact: true }).click();
    await page.getByLabel('Số giấy tờ', { exact: true }).fill(number);
    await page.getByRole('button', { name: 'Tạo người thuê' }).click();

    await expect(page.getByRole('heading', { level: 1, name })).toBeAttached();
    await page.getByRole('button', { name: 'Hiện số giấy tờ' }).click();
    await expect(page.getByText(number, { exact: true })).toBeVisible();
    expect(creates).toHaveLength(1);
    expect(creates[0]).toMatch(/^[\da-f-]{36}$/);

    await page.getByRole('link', { name: 'Quay lại danh sách' }).click();
    await page
      .getByLabel('Họ và tên', { exact: true })
      .fill(`kiem thu dang ${stamp.toLowerCase()}`);
    await page.getByRole('button', { name: 'Tìm kiếm', exact: true }).click();
    const table = page.getByRole('table', { name: 'Danh sách người thuê' });
    await expect(table.getByRole('link', { name, exact: true })).toBeVisible();
    for (const { url } of searches) expect(new URL(url).search).toBe('');
    expect(searches.at(-1)?.body).toContain(stamp.toLowerCase());
    await expect(page).toHaveURL(
      new RegExp(`/app/tenants\\?propertyId=${propertyId}$`),
    );

    // The same document number again is a duplicate, with no hint of the first Tenant.
    await page.getByRole('link', { name: 'Tạo người thuê' }).click();
    await expect(page).toHaveURL(/\/app\/tenants\/new\?/);
    await page.getByLabel('Họ và tên', { exact: true }).fill(`${name} 2`);
    await page.getByRole('combobox', { name: 'Loại giấy tờ' }).click();
    await page.getByRole('option', { name: 'Hộ chiếu', exact: true }).click();
    await page
      .getByLabel('Số giấy tờ', { exact: true })
      .fill(` ${number.toLowerCase()} `);
    await page.getByRole('button', { name: 'Tạo người thuê' }).click();
    await expect(page.getByText('Số giấy tờ này đã tồn tại.')).toBeVisible();
  });
});
