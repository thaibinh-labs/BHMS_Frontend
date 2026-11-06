/* eslint-disable playwright/no-wait-for-timeout -- Deliberately wait past expiry to verify paused notifications remain mounted. */
import { expect, test, type Page } from '@playwright/test';

import {
  expectContinuousProgress,
  progressScale,
} from '../notification-lifecycle.helpers';

const showNotification = async (page: Page, type: string) => {
  await page.goto(`/iframe.html?id=ui-notifications--${type}&viewMode=story`);
  await page.getByRole('button', { name: 'Hiển thị thông báo' }).click();
  const toast = page.locator('[data-notification-id]');
  await expectContinuousProgress(toast.locator('[data-notification-progress]'));

  return toast;
};

const reopenNotification = async (page: Page) => {
  await page.getByRole('button', { name: 'Hiển thị thông báo' }).click();
  const toast = page.locator('[data-notification-id]');
  await expect(toast).toBeVisible();
  await expectContinuousProgress(toast.locator('[data-notification-progress]'));
};

test('info Storybook notification pauses on hover, closes by pointer, and reopens', async ({
  page,
}) => {
  const toast = await showNotification(page, 'info');
  const line = toast.locator('[data-notification-progress]');
  await toast.hover();
  const paused = await progressScale(line);
  await page.waitForTimeout(3100);
  expect(await progressScale(line)).toBe(paused);
  await toast.getByRole('button', { name: 'Đóng thông báo' }).click();
  await expect(toast).toHaveCount(0);
  await reopenNotification(page);
});

for (const [type, action] of [
  ['success', 'Enter'],
  ['warning', 'Space'],
]) {
  test(`${type} Storybook notification pauses for focus, closes by ${action}, and reopens`, async ({
    page,
  }) => {
    const toast = await showNotification(page, type);
    const close = toast.getByRole('button', { name: 'Đóng thông báo' });
    await close.focus();
    await page.waitForTimeout(3100);
    await expect(close).toBeFocused();
    await close.press(action);
    await expect(toast).toHaveCount(0);
    await reopenNotification(page);
  });
}

test('error Storybook notification expires without interaction and reopens', async ({
  page,
}) => {
  const toast = await showNotification(page, 'error');
  await expect(toast).toHaveCount(0, { timeout: 5000 });
  await reopenNotification(page);
});
