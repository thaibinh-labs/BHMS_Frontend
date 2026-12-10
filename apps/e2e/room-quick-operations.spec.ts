import type { Locator } from '@playwright/test';

import { expect, smokeAt, test, type Page } from './mock-test';
import {
  prepareRoomWorkspace,
  expectNoRoomOverflow,
  previewRoomId,
} from './room-phase3-fixtures';

for (const width of [375, 1440]) {
  test(`dirty drawer dismissal and browser history guard at ${width}px`, async ({
    page,
  }) => {
    await prepareRoomWorkspace(page, width);
    const background = page.url();
    await page
      .getByRole('button', { name: 'Xem nhanh phòng PREVIEW', exact: true })
      .click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Chỉnh sửa phòng', exact: true })
      .click();
    await page
      .getByRole('dialog', { name: 'Chỉnh sửa phòng PREVIEW', exact: true })
      .getByLabel('Loại phòng', { exact: true })
      .fill('Unsaved draft');
    await page.goBack();
    const guard = page.getByRole('alertdialog', {
      name: 'Bỏ thay đổi chưa lưu?',
      exact: true,
    });
    await expect(guard).toBeVisible();
    await guard.getByRole('button', { name: 'Ở lại', exact: true }).click();
    await page
      .getByRole('button', { name: 'Đóng xem nhanh phòng', exact: true })
      .click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    await expect(page).toHaveURL(background);
  });
}

// Wide tables show quick view as one icon-only button with a tooltip.
const checkWideQuickAction = async (
  page: Page,
  quick: Locator,
  width: number,
) => {
  if (width < 1024) return;
  const actions = page
    .getByRole('row')
    .filter({ has: quick })
    .getByRole('cell')
    .last();
  await expect(actions.getByRole('button')).toHaveCount(1);
  await expect(actions.getByRole('link')).toHaveCount(0);
  await expect(quick).toHaveText('');
  await expect(quick.locator('svg')).toHaveCount(1);
  await quick.hover();
  await expect(
    page.getByRole('tooltip', { name: 'Xem nhanh', exact: true }),
  ).toBeVisible();
};

for (const width of [375, 768, 1024, 1440]) {
  test(
    `preview, embedded edit, lifecycle and focus return at ${width}px`,
    { tag: smokeAt(width, 1440) },
    async ({ page }, info) => {
      await prepareRoomWorkspace(page, width);
      const quick = page.getByRole('button', {
        name: 'Xem nhanh phòng PREVIEW',
        exact: true,
      });
      const background = page.url();

      await checkWideQuickAction(page, quick, width);

      await quick.click();
      await expect(page).toHaveURL(
        new RegExp(`roomPreviewId=${previewRoomId}`),
      );
      const drawer = page.getByRole('dialog', {
        name: 'Xem nhanh phòng PREVIEW',
        exact: true,
      });
      await expect(
        drawer.getByText('9.223.372.036.854.775.807 ₫', { exact: true }),
      ).toBeVisible();
      await expect(
        drawer.getByRole('link', { name: 'Mở trang chi tiết' }),
      ).not.toHaveAttribute('href', /roomPreviewId/);
      await expectNoRoomOverflow(page);
      await page.screenshot({
        path: info.outputPath(`room-preview-${width}.png`),
        fullPage: true,
      });
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(page).toHaveURL(background);
      await expect(quick).toBeFocused();
      await page.goForward();
      await expect(drawer).toBeVisible();
      const previewUrl = page.url();
      await drawer
        .getByRole('button', { name: 'Chỉnh sửa phòng', exact: true })
        .click();
      const editor = page.getByRole('dialog', {
        name: 'Chỉnh sửa phòng PREVIEW',
        exact: true,
      });
      await expect(page.getByRole('dialog')).toHaveCount(1);
      await editor
        .getByLabel('Loại phòng', { exact: true })
        .fill('Edited in drawer');
      await editor.getByRole('combobox', { name: 'Tầng', exact: true }).focus();
      await page.keyboard.press('ArrowDown');
      await expect(
        page.getByRole('option', { name: 'Chọn tầng', exact: true }),
      ).toBeVisible();
      await expect(
        page.getByRole('combobox', { name: 'Tìm tầng', exact: true }),
      ).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(editor).toBeVisible();
      await editor
        .getByRole('button', { name: 'Lưu thay đổi', exact: true })
        .click();
      await expect(drawer).toBeVisible();
      await expect(
        drawer.getByText('Edited in drawer', { exact: true }),
      ).toBeVisible();
      await expect(page).toHaveURL(previewUrl);
      await drawer
        .getByRole('button', { name: 'Ngưng hoạt động', exact: true })
        .click();
      const lifecycle = page.getByRole('dialog', {
        name: 'Thay đổi trạng thái phòng PREVIEW',
        exact: true,
      });
      await lifecycle
        .getByLabel('Lý do', { exact: true })
        .fill('Synthetic quick lifecycle');
      await lifecycle.getByRole('checkbox').check();
      await lifecycle
        .getByRole('button', { name: 'Xác nhận', exact: true })
        .click();
      await expect(
        drawer.getByRole('button', { name: 'Kích hoạt lại', exact: true }),
      ).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(
        page.getByRole('heading', { name: 'Kết quả phòng', exact: true }),
      ).toBeFocused();
      await expect(
        page.getByText('0 phòng phù hợp', { exact: true }),
      ).toBeVisible();
      await expectNoRoomOverflow(page);
    },
  );
}

for (const width of [375, 1440]) {
  test(
    `consecutive creation keeps one dialog and exact defaults at ${width}px`,
    { tag: smokeAt(width, 1440) },
    async ({ page }) => {
      await prepareRoomWorkspace(page, width);
      const original = page.url();
      await page
        .getByRole('button', { name: 'Tạo phòng', exact: true })
        .click();
      const form = page.getByRole('dialog', { name: 'Tạo phòng', exact: true });
      await form.getByLabel('Mã phòng', { exact: true }).fill('NEXT1');
      await form.getByLabel('Loại phòng', { exact: true }).fill('Standard');
      await form
        .getByLabel('Giá thuê hiện tại (VND)', { exact: true })
        .fill('9223372036854775807');
      await form.getByLabel('Sức chứa', { exact: true }).fill('2');
      await form
        .getByRole('button', { name: 'Lưu và tạo tiếp', exact: true })
        .click();
      await expect(form.getByLabel('Mã phòng', { exact: true })).toHaveValue(
        '',
      );
      await expect(form.getByLabel('Mã phòng', { exact: true })).toBeFocused();
      await expect(
        form.getByLabel('Giá thuê hiện tại (VND)', { exact: true }),
      ).toHaveValue('9.223.372.036.854.775.807');
      await expect(page.getByRole('dialog')).toHaveCount(1);
      await form.getByLabel('Mã phòng', { exact: true }).fill('NEXT2');
      // Implicit Enter must use ordinary Create, not continuation.
      await form.getByLabel('Mã phòng', { exact: true }).press('Enter');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(page).toHaveURL(original);
      await expect(
        page.getByRole('link', { name: 'NEXT1 · Standard', exact: true }),
      ).toBeVisible();
      await expect(
        page.getByRole('link', { name: 'NEXT2 · Standard', exact: true }),
      ).toBeVisible();
      await expectNoRoomOverflow(page);
    },
  );
}
