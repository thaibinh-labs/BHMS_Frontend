import { expect, test, type Page } from '@playwright/test';

const signIn = async (page: Page, account = 'owner') => {
  await page.getByLabel('Tên đăng nhập').fill(account);
  await page.getByLabel('Mật khẩu').fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
};

test.describe('Gate B7 mock access and application shell', () => {
  test('redirects an anonymous visitor through login and into the requested module', async ({
    page,
  }) => {
    await page.goto('/app/properties');

    await expect(
      page.getByRole('heading', { name: 'Đăng nhập BHMS' }),
    ).toBeVisible();
    await expect(page.getByTitle('Mock data / development only')).toBeVisible();
    await expect(page.getByRole('banner')).toHaveCount(0);
    await signIn(page);

    await expect(page).toHaveURL(/\/app\/properties$/);
    await expect(page.getByRole('banner')).toContainText('BHMS');
    await expect(
      page.getByRole('navigation', { name: 'Điều hướng chính' }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Khu trọ và phòng' }),
    ).toBeVisible();
    await expect(page.getByText('Chưa sẵn sàng')).toBeVisible();
  });

  test('signs out to login and remains anonymous after a refresh', async ({
    page,
  }) => {
    await page.goto('/app');
    await signIn(page);

    await page.getByRole('button', { name: 'Chủ hệ thống' }).click();
    await page.getByRole('menuitem', { name: 'Đăng xuất' }).click();

    await expect(page).toHaveURL(/\/login$/);
    await page.reload();
    await expect(
      page.getByRole('heading', { name: 'Đăng nhập BHMS' }),
    ).toBeVisible();
  });

  test('opens the responsive mobile navigation sheet after mock sign-in', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/app');
    await signIn(page, 'cashier');

    await page.getByRole('button', { name: 'Mở điều hướng' }).click();
    await expect(
      page.getByRole('navigation', { name: 'Điều hướng chính' }),
    ).toBeVisible();
    await expect(page.getByText('Vận hành')).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Hóa đơn, thanh toán và công nợ' }),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Khu trọ và phòng' }),
    ).toHaveCount(0);
  });
});
