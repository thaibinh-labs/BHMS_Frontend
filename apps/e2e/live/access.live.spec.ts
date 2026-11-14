import { expect, test, type BrowserContext, type Page } from '@playwright/test';

// Credentials and identifiers must reference an isolated, pre-provisioned dataset.
const required = [
  'BHMS_E2E_OWNER_EMAIL',
  'BHMS_E2E_OWNER_PASSWORD',
  'BHMS_E2E_DELEGATE_EMAIL',
  'BHMS_E2E_DELEGATE_PASSWORD',
  'BHMS_E2E_PROPERTY_ID',
  'BHMS_E2E_MEMBER_ID',
  'BHMS_E2E_MEMBER_GRANT',
  'BHMS_E2E_DATASET',
];

const missing = required.filter((key) => !process.env[key]);

const ready =
  missing.length === 0 && process.env.BHMS_E2E_DATASET === 'preprovisioned';

const signIn = async (
  page: Page,
  path: string,
  account: 'OWNER' | 'DELEGATE',
) => {
  await page.goto(path);
  await page
    .getByLabel('Email', { exact: true })
    .fill(process.env[`BHMS_E2E_${account}_EMAIL`]!);
  await page
    .getByLabel('Mật khẩu', { exact: true })
    .fill(process.env[`BHMS_E2E_${account}_PASSWORD`]!);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
};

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

// A fresh sign-in also exercises server invalidation of changed target sessions.
const restoreGrant = async (
  context: BrowserContext,
  path: string,
  grantName: string,
  original: boolean,
  changed: boolean,
) => {
  if (!changed) return;
  const restore = await context.newPage();
  await signIn(restore, path, 'DELEGATE');
  await expect(
    restore.getByRole('button', { name: 'Lưu thay đổi' }),
  ).toBeEnabled();
  await restore
    .getByRole('checkbox', { name: grantName, exact: true })
    .setChecked(original);
  await restore.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(
    restore.getByText('Đã lưu thay đổi.', { exact: true }),
  ).toBeVisible();
  await restore.close();
};

test.describe('Authenticated live I0–I2 journeys', () => {
  test.skip(
    !ready,
    'Dedicated dataset and environment-supplied credentials are required.',
  );

  test('I0 Owner session and global user/role contracts', async ({ page }) => {
    await signIn(page, '/app/access?scope=all', 'OWNER');
    await expect(
      page.getByRole('table', { name: 'Danh sách người dùng' }),
    ).toBeVisible();
    await expect(
      page.getByText('Dữ liệu mô phỏng', { exact: true }),
    ).toHaveCount(0);
    await page.getByRole('tab', { name: 'Vai trò', exact: true }).click();
    await expect(
      page.getByRole('table', { name: 'Danh sách vai trò' }),
    ).toBeVisible();
  });

  test('I1 delegate discovery and explicit Property access', async ({
    page,
  }) => {
    await signIn(page, '/app/access', 'DELEGATE');
    await expect(page).toHaveURL(/propertyId=[a-f\d-]+/);
    await page.getByRole('combobox', { name: /Phạm vi khu trọ:/ }).click();
    await expect(page.getByRole('option').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await page.goto(
      `/app/access?propertyId=${process.env.BHMS_E2E_PROPERTY_ID}`,
    );
    await expect(
      page.getByRole('table', { name: 'Danh sách thành viên' }),
    ).toBeVisible();
  });

  test('I2 delegated member write with loaded revision, followed by explicit restoration', async ({
    page,
    context,
  }) => {
    const path = `/app/access/members/${process.env.BHMS_E2E_MEMBER_ID}?propertyId=${process.env.BHMS_E2E_PROPERTY_ID}`;
    await signIn(page, path, 'DELEGATE');
    const save = page.getByRole('button', { name: 'Lưu thay đổi' });
    await expect(save).toBeEnabled();
    const grantName = process.env.BHMS_E2E_MEMBER_GRANT!;
    const grant = page.getByRole('checkbox', { name: grantName, exact: true });
    await expect(grant).toBeEnabled();
    const original = await grant.isChecked();
    let changed = false;

    try {
      await grant.setChecked(!original);
      await save.click();
      await expect(
        page.getByText('Đã lưu thay đổi.', { exact: true }),
      ).toBeVisible();
      changed = true;
    } finally {
      await restoreGrant(context, path, grantName, original, changed);
    }
  });
});
