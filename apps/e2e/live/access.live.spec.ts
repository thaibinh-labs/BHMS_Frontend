import { expect, test, type Page } from '@playwright/test';

// Credentials and identifiers must reference an isolated, pre-provisioned dataset.
const required = [
  'BHMS_E2E_OWNER_EMAIL',
  'BHMS_E2E_OWNER_PASSWORD',
  'BHMS_E2E_PROPERTY_ID',
  'BHMS_E2E_MEMBER_ID',
  'BHMS_E2E_DATASET',
];

const missing = required.filter((key) => !process.env[key]);

const ready =
  missing.length === 0 && process.env.BHMS_E2E_DATASET === 'preprovisioned';

const signIn = async (page: Page, path: string) => {
  await page.goto(path);
  await page
    .getByLabel('Email', { exact: true })
    .fill(process.env.BHMS_E2E_OWNER_EMAIL!);
  await page
    .getByLabel('Mật khẩu', { exact: true })
    .fill(process.env.BHMS_E2E_OWNER_PASSWORD!);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
};

const roles = ['Quản lý', 'Thu ngân/Kế toán'] as const;

test('live prerequisites are explicit', () => {
  expect(
    missing,
    'Missing environment variable names; authenticated live evidence is blocked.',
  ).toEqual([]);
  expect(
    process.env.BHMS_E2E_DATASET,
    'Use only a dedicated pre-provisioned test dataset.',
  ).toBe('preprovisioned');
});

test.describe('Authenticated live access administration in Users', () => {
  test.skip(
    !ready,
    'Dedicated dataset and environment-supplied credentials are required.',
  );

  test('Owner lists the members of a Property', async ({ page }) => {
    const property = process.env.BHMS_E2E_PROPERTY_ID!;
    await signIn(page, `/app/users?scope=all&property=${property}`);
    const table = page.getByRole('table', { name: 'Danh sách tài khoản' });
    await expect(table).toBeVisible();
    await expect(
      table.getByRole('link', { name: /Xem tài khoản/ }).first(),
    ).toBeVisible();
    await expect(
      page.getByText('Dữ liệu mô phỏng', { exact: true }),
    ).toHaveCount(0);
  });

  test('Owner changes a member role with the loaded revision, then restores it', async ({
    page,
  }) => {
    await signIn(
      page,
      `/app/users/${process.env.BHMS_E2E_MEMBER_ID}?scope=all&tab=access`,
    );
    const save = page.getByRole('button', { name: 'Lưu thay đổi' });
    const role = page.getByRole('combobox', { name: 'Vai trò tại khu trọ 1' });
    await expect(role).toBeEnabled();
    const original = (await role.textContent())?.trim() ?? '';
    const other = roles.find((name) => name !== original)!;

    const choose = async (name: string) => {
      await role.click();
      await page.getByRole('option', { name, exact: true }).click();
      await save.click();
      await page.getByRole('button', { name: 'Xác nhận' }).click();
      await expect(
        page.getByText('Đã lưu thay đổi.', { exact: true }),
      ).toBeVisible();
    };

    await choose(other);
    await choose(original);
    await expect(role).toHaveText(original);
  });
});
