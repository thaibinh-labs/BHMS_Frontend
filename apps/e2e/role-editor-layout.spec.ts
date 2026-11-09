import type { Locator } from '@playwright/test';

import { expect, test, type Page } from './mock-test';

const propertyId = '10000000-0000-4000-8000-000000000001';
const roleId = '20000000-0000-4000-8000-000000000004';

const openEditor = async (
  page: Page,
  account = 'delegate',
  path = `/app/access/roles/${roleId}?propertyId=${propertyId}`,
) => {
  await page.goto(path);
  await page.getByLabel('Email', { exact: true }).fill(`${account}@local`);
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(
    page.getByRole('button', { name: 'Lưu thay đổi' }),
  ).toBeDisabled();
  await expect(
    page.getByRole('switch', { name: 'Vai trò hoạt động' }),
  ).toBeEnabled();
};

test('invalid create focuses its labelled name and leaving removes the form footer', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openEditor(page);
  await page.getByRole('link', { name: 'Quay lại danh sách' }).click();
  await expect(page.locator('[data-form-actions]')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Vai trò', exact: true }).click();
  await page.getByRole('link', { name: 'Tạo vai trò' }).click();
  await page.getByRole('button', { name: 'Tạo vai trò', exact: true }).click();
  await expect(page.getByLabel('Tên vai trò', { exact: true })).toBeFocused();
  await expect(page.getByLabel('Tên vai trò', { exact: true })).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  await page.getByRole('link', { name: 'Quay lại danh sách' }).click();
  await expect(page.locator('[data-form-actions]')).toHaveCount(0);
  await expect
    .poll(() =>
      page.evaluate(() =>
        document.documentElement.style.getPropertyValue('--sticky-form-height'),
      ),
    )
    .toBe('0px');
});

test('scope label is hidden for global roles and retained in other access editors', async ({
  page,
}) => {
  await openEditor(
    page,
    'owner',
    '/app/access/roles/20000000-0000-4000-8000-000000000002?scope=all',
  );
  await expect(page.getByLabel('Phạm vi hiện tại')).toHaveCount(0);
  // Keep the fixture-backed session alive through client-side navigation.
  await page.getByRole('link', { name: 'Quay lại danh sách' }).click();
  await page
    .getByRole('tab', { name: 'Quyền người dùng', exact: true })
    .click();
  await page
    .getByRole('link', { name: 'Quản lý khu trọ', exact: true })
    .click();
  await expect(page.getByLabel('Phạm vi hiện tại')).toBeVisible();
  await expect(page.getByLabel('Phạm vi hiện tại')).toContainText(
    'Quản trị toàn hệ thống',
  );
  await expect(page.getByRole('button', { name: 'Lưu thay đổi' })).toHaveText(
    'Lưu thay đổi',
  );
  await expect(
    page.getByRole('link', { name: 'Quay lại danh sách' }),
  ).toHaveText('Quay lại');
});

const collapse = async (details: Locator) => {
  if ((await details.getAttribute('open')) !== null)
    await details.locator('summary').click();
};

test('permission filtering expands matches and restores groups without losing selections', async ({
  page,
}) => {
  await openEditor(page);
  const finance = page
    .locator('details')
    .filter({ hasText: 'Tài chính vận hành' });
  await collapse(finance);
  const query = page.getByRole('textbox', {
    name: 'Tìm theo tên hoặc mã quyền',
  });
  await query.fill('invoice.read');
  await expect(finance).toHaveAttribute('open', '');
  const grant = page.getByRole('checkbox', { name: /invoice\.read/ });
  await grant.check();
  await query.fill('');
  await expect(finance).not.toHaveAttribute('open', '');
  await finance.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(finance).toHaveAttribute('open', '');
  await page.keyboard.press('Space');
  await expect(finance).not.toHaveAttribute('open', '');
  await page.keyboard.press('Enter');
  await expect(grant).toBeChecked();
  const code = page.locator('#role-capability-invoice-read-key');
  await expect(code).toHaveClass('sr-only');
  await page
    .getByRole('checkbox', { name: 'Hiện mã quyền', exact: true })
    .check();
  await expect(code).not.toHaveClass('sr-only');
  await expect(grant).toHaveAccessibleName(/Hóa đơn Xem invoice\.read/);
  await page
    .getByRole('combobox', { name: 'Lọc theo trạng thái cấp quyền' })
    .click();
  await page.getByRole('option', { name: 'Chưa cấp', exact: true }).click();
  await expect(grant).toHaveCount(0);
  await page
    .getByRole('combobox', { name: 'Lọc theo trạng thái cấp quyền' })
    .click();
  await page.getByRole('option', { name: 'Tất cả quyền', exact: true }).click();
  await expect(grant).toBeChecked();
  await query.fill('no-such-permission');
  await expect(page.getByText('Không có quyền phù hợp')).toBeVisible();
  await query.fill('');
  await expect(grant).toBeChecked();
});

for (const { width, zoom } of [
  { width: 320, zoom: 1 },
  { width: 768, zoom: 1 },
  { width: 1280, zoom: 1 },
  { width: 1280, zoom: 2 },
]) {
  test(`role editor focus and sticky save at ${width}px and ${zoom * 100}% reflow`, async ({
    page,
  }) => {
    // Browser zoom reflows the page to a smaller CSS viewport. CSS zoom does
    // not change media queries, so use equivalent viewport dimensions here.
    await page.setViewportSize({ width: width / zoom, height: 800 / zoom });
    await openEditor(page);
    await expect(page.getByLabel('Phạm vi hiện tại')).toHaveCount(0);
    const footer = page.locator('[data-form-actions="sticky"]');
    const name = page.getByLabel('Tên vai trò', { exact: true });
    const active = page.getByRole('switch', { name: 'Vai trò hoạt động' });
    const back = page.getByRole('link', { name: 'Quay lại danh sách' });
    const save = page.getByRole('button', { name: 'Lưu thay đổi' });
    await expect(footer).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(
      page.getByRole('region', { name: 'Thao tác vai trò' }),
    ).toHaveCount(0);
    await expect(save).toBeDisabled();
    await expect(save).toHaveAccessibleDescription('Không có thay đổi');
    const statusTarget = (await active.locator('..').boundingBox())!;
    expect(statusTarget.height).toBeGreaterThanOrEqual(44);
    expect(statusTarget.width).toBeGreaterThanOrEqual(44);
    await expect(back.locator('svg')).toHaveAttribute('aria-hidden', 'true');
    await name.focus();
    await expect(name).toHaveAttribute('readonly', '');
    await page
      .getByRole('checkbox', { name: 'Hiện mã quyền', exact: true })
      .check();
    const closedGroups = page.locator('details:not([open]) > summary');
    while (await closedGroups.count()) await closedGroups.first().click();
    const last = page.getByRole('checkbox', {
      name: /report\.financial\.read/,
    });
    await last.focus();
    await expect
      .poll(async () => {
        const bounds = (await last.boundingBox())!;
        const header = (await page.locator('header').boundingBox())!;
        const bar = (await footer.boundingBox())!;

        return (
          bounds.y >= header.y + header.height &&
          bounds.y + bounds.height <= bar.y
        );
      })
      .toBe(true);
    expect(
      (await last.locator('..').boundingBox())!.height,
    ).toBeGreaterThanOrEqual(44);
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      )
      .toBe(true);
    await last.setChecked(!(await last.isChecked()));
    await expect(save).toBeEnabled();
    const bounds = (await save.boundingBox())!;
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(800 / zoom);
    await page.screenshot({
      path: `test-results/role-footer-${width}-${zoom}.png`,
    });
    await save.click();
    await expect(
      page.getByText('Đã lưu thay đổi.', { exact: true }),
    ).toBeVisible();
    await expect(save).toBeDisabled();
  });
}
