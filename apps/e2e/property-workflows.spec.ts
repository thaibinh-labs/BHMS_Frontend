import { expect, test, type Page } from '@playwright/test';

test.use({ trace: 'off', video: 'off', screenshot: 'off' });
const signIn = async (page: Page, path: string) => {
  await page.goto(path);
  await page.getByLabel('Email', { exact: true }).fill('owner@local');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
};
const lifecycle = async (page: Page, label: string) => {
  const button = page.getByRole('button', { name: label, exact: true });
  if (await button.isVisible()) await button.click();
  else {
    await page.getByRole('button', { name: 'Thêm thao tác trang' }).click();
    await page.getByRole('menuitem', { name: label, exact: true }).click();
  }
};
for (const width of [375, 768, 1440]) {
  test(`Property creation, edit and lifecycle at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await signIn(page, '/app/properties/new');
    await page.getByRole('button', { name: 'Tạo khu trọ', exact: true }).click();
    await expect(page.getByLabel('Mã khu trọ', { exact: true })).toBeFocused();
    await page.getByLabel('Mã khu trọ', { exact: true }).fill('BROWSER');
    await page.getByLabel('Tên khu trọ', { exact: true }).fill('Browser Property');
    await page.getByRole('button', { name: 'Tạo khu trọ', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'BROWSER · Browser Property', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Chỉnh sửa khu trọ', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
    await dialog.getByLabel('Tên khu trọ', { exact: true }).fill('Edited Browser Property');
    await dialog.getByRole('button', { name: 'Lưu thay đổi' }).click();
    await expect(dialog).toBeHidden();
    await lifecycle(page, 'Ngưng hoạt động khu trọ');
    await dialog.getByLabel('Lý do', { exact: true }).fill('Synthetic closure');
    await dialog.getByRole('checkbox').check();
    await dialog.getByRole('button', { name: 'Xác nhận', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('region', { name: 'Thông tin khu trọ' }).getByText('Ngưng hoạt động', { exact: true })).toBeVisible();
    await lifecycle(page, 'Kích hoạt lại khu trọ');
    await dialog.getByLabel('Lý do', { exact: true }).fill('Synthetic reopening');
    await dialog.getByRole('checkbox').check();
    await dialog.getByRole('button', { name: 'Xác nhận', exact: true }).click();
    await expect(dialog).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    await page.getByRole('navigation', { name: 'Đường dẫn trang' }).getByRole('link', { name: 'Khu trọ và phòng', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Khu trọ và phòng', exact: true })).toBeVisible();
    await page.getByLabel('Tìm khu trọ', { exact: true }).fill('Edited Browser');
    await expect(page.getByRole('link', { name: 'BROWSER · Edited Browser Property', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  });
}
