import { expect, test } from '@playwright/test';

test.describe('Foundation B application shell', () => {
  test('renders the desktop shell and an intentional module state', async ({
    page,
  }) => {
    await page.goto('/app/properties');

    await expect(page.getByRole('banner')).toContainText('BHMS');
    await expect(
      page.getByRole('navigation', { name: 'Điều hướng chính' }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Khu trọ và phòng' }),
    ).toBeVisible();
    await expect(page.getByText('Chưa sẵn sàng')).toBeVisible();
  });

  test('opens the responsive mobile navigation sheet', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/app');

    await page.getByRole('button', { name: 'Mở điều hướng' }).click();
    await expect(
      page.getByRole('navigation', { name: 'Điều hướng chính' }),
    ).toBeVisible();
    await expect(page.getByText('Vận hành')).toBeVisible();
  });
});
