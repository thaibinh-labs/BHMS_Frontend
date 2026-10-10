import { expect, test } from '@playwright/test';

import { pageSystemChecks } from '../page-system-checks';

pageSystemChecks(
  '/iframe.html?id=layouts-page-system--reference&viewMode=story',
);

test('empty, absent-primary and pending stories expose appropriate actions', async ({
  page,
}) => {
  await page.goto(
    '/iframe.html?id=layouts-page-system--empty-actions&viewMode=story',
  );
  await expect(
    page.getByRole('group', { name: 'Thao tác trang', exact: true }),
  ).toHaveCount(0);
  await page.goto(
    '/iframe.html?id=layouts-page-system--no-primary&viewMode=story',
  );
  await expect(
    page.getByRole('button', { name: 'Tạo người dùng', exact: true }),
  ).toBeVisible();
  await page.goto(
    '/iframe.html?id=layouts-page-system--pending&viewMode=story',
  );
  await expect(
    page.getByRole('button', { name: 'Tạo người dùng', exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Lưu thay đổi', exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Hủy', exact: true }),
  ).toBeDisabled();
});
