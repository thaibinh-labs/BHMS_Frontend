import { expect, test } from '@playwright/test';

test('busy button keeps its exact name and Dialog restores keyboard focus', async ({
  page,
}) => {
  await page.goto(
    '/iframe.html?id=ui-button--interaction-states&viewMode=story',
  );
  const saving = page.getByRole('button', { name: 'Saving', exact: true });
  await expect(saving).toBeDisabled();
  await expect(saving).toHaveAttribute('aria-busy', 'true');
  await expect(saving.getByRole('img')).toHaveCount(0);
  await page.goto('/iframe.html?id=ui-dialog--demo&viewMode=story');
  const trigger = page.getByRole('button', {
    name: 'Open Dialog',
    exact: true,
  });
  await trigger.click();
  await expect(
    page.getByRole('dialog', { name: 'Example dialog' }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test('DataTable accessible label and operational filter reset', async ({
  page,
}) => {
  await page.goto(
    '/iframe.html?id=data-display-datatable--operational-list&viewMode=story',
  );
  await expect(
    page.getByRole('table', { name: 'Danh sách mẫu' }),
  ).toBeVisible();
  await page.getByRole('textbox', { name: 'Từ khóa' }).fill('sample');
  await page.getByRole('button', { name: /Xóa bộ lọc/ }).click();
  await expect(page.getByRole('textbox', { name: 'Từ khóa' })).toHaveValue('');
});

test('stable API states keep backend titles out of product copy', async ({
  page,
}) => {
  await page.goto(
    '/iframe.html?id=states-statesurface--stable-api-errors&viewMode=story',
  );
  await expect(
    page.getByRole('heading', { name: 'Không tìm thấy dữ liệu' }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Dữ liệu đã thay đổi' }),
  ).toHaveCount(1);
  await expect(
    page.getByRole('heading', { name: 'Dữ liệu đã tồn tại' }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Trạng thái không cho phép thao tác' }),
  ).toBeVisible();
  await expect(page.getByText('Server wording is not rendered')).toHaveCount(0);
});

test('presentation shell retains safe scope slot on small screens', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 900 });
  await page.goto(
    '/iframe.html?id=application-shell--contextual-shell&viewMode=story',
  );
  await expect(
    page.getByRole('button', { name: 'Phạm vi khu trọ', exact: true }),
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Mở điều hướng' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(
    page.getByRole('button', { name: 'Mở điều hướng' }),
  ).toBeFocused();
});
