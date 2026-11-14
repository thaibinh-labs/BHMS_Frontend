// Lifetime, pause and reduced-motion timing are covered with fake timers in
// notification-lifetime.test.tsx; these checks keep real-browser dismissal only.
import { expect, test, type Page } from './mock-test';

const loginFailure = async (page: Page) => {
  await page.route('**/api/v1/users/login', (route) =>
    route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({ code: 'authentication_required' }),
    }),
  );
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill('owner@local');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('incorrect');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  const toast = page.locator('[data-notification-id]');
  await expect(toast).toBeVisible();
  await expect(toast).toHaveAttribute('data-notification-phase', 'visible');

  return toast;
};

test('app Close supports pointer dismissal while hovered at 375px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  const toast = await loginFailure(page);
  const close = toast.getByRole('button', { name: 'Đóng thông báo' });
  const bounds = await close.boundingBox();
  expect(bounds?.width).toBeGreaterThanOrEqual(44);
  expect(bounds?.height).toBeGreaterThanOrEqual(44);
  await toast.hover();
  await close.click();
  await expect(toast).toHaveCount(0);
  await expect(page.getByLabel('Email', { exact: true })).toHaveValue(
    'owner@local',
  );
});

for (const action of ['Enter', 'Space']) {
  const width = 1280;

  test(`app Close supports ${action} at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const toast = await loginFailure(page);
    const close = toast.getByRole('button', { name: 'Đóng thông báo' });
    const bounds = await close.boundingBox();
    expect(bounds?.width).toBeGreaterThanOrEqual(44);
    expect(bounds?.height).toBeGreaterThanOrEqual(44);
    await close.focus();
    await expect(close).toBeFocused();
    await close.press(action);
    await expect(toast).toHaveCount(0);
    await expect(page.getByLabel('Email', { exact: true })).toHaveValue(
      'owner@local',
    );
  });
}
