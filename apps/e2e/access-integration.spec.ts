import { expect, test, type Page } from '@playwright/test';

const P = '10000000-0000-4000-8000-000000000001';
const manager = '00000000-0000-4000-8000-000000000002';
const delegate = '00000000-0000-4000-8000-000000000004';
const localRole = '20000000-0000-4000-8000-000000000004';
const signIn = async (page: Page, path: string, account = 'owner') => {
  await page.goto(path);
  await page.getByLabel('Email', { exact: true }).fill(`${account}@local`);
  await page.getByLabel('Mật khẩu').fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
};

test('Owner replacement preserves untouched Property assignment and loaded revision', async ({
  page,
}) => {
  await signIn(page, `/app/access/users/${manager}?scope=all`);
  await expect(
    page.getByRole('button', { name: 'Lưu thay đổi' }),
  ).toBeEnabled();
  const first = page.getByRole('group', { name: 'Khu trọ 1', exact: true });
  await first
    .getByRole('checkbox', { name: 'tenant.manage', exact: true })
    .check();
  const sent = page.waitForRequest(
    (request) =>
      request.method() === 'PUT' &&
      request.url().endsWith(`/users/${manager}/access`),
  );
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  const body = (await sent).postDataJSON();
  expect(body.accessVersion).toBe('00000000-0000-4000-8000-000000000102');
  expect(body.assignments).toHaveLength(2);
  expect(body.assignments[1]).toEqual({
    propertyId: '10000000-0000-4000-8000-000000000002',
    roleId: '20000000-0000-4000-8000-000000000002',
    extraCapabilities: [],
  });
  await expect(
    page.getByText('Đã lưu thay đổi.', { exact: true }),
  ).toBeVisible();
});
test('delegate discovery, local role create/edit/deactivate and immutable name', async ({
  page,
}) => {
  await signIn(page, '/app/access', 'delegate');
  await expect(page).toHaveURL(new RegExp(`propertyId=${P}`));
  await page.getByRole('tab', { name: 'Vai trò', exact: true }).click();
  await page.getByRole('link', { name: 'Tạo vai trò khu trọ' }).click();
  await expect(
    page.getByRole('button', { name: 'Lưu thay đổi' }),
  ).toBeEnabled();
  await page.getByLabel('Tên vai trò').fill('Vai trò browser');
  await page
    .getByRole('checkbox', { name: 'property.read', exact: true })
    .check();
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(page).toHaveURL(/\/access\/roles\/[a-f\d-]+\?propertyId=/);
  await expect(page.getByLabel('Tên vai trò')).toHaveAttribute('readonly', '');
  await expect(
    page.getByRole('button', { name: 'Lưu thay đổi' }),
  ).toBeEnabled();
  await page
    .getByRole('checkbox', { name: 'tenant.read', exact: true })
    .check();
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(
    page.getByText('Đã lưu thay đổi.', { exact: true }),
  ).toBeVisible();
  await page.getByRole('checkbox', { name: 'Vai trò hoạt động' }).uncheck();
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(
    page.getByRole('alertdialog', { name: 'Ngưng hoạt động vai trò?' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Xác nhận', exact: true }).click();
  await expect(
    page.getByRole('checkbox', { name: 'Vai trò hoạt động' }),
  ).not.toBeChecked();
});
test('conflict error announces itself, retains draft, and explicit reload is guarded', async ({
  page,
}) => {
  await signIn(
    page,
    `/app/access/members/${manager}?propertyId=${P}`,
    'delegate',
  );
  const save = page.getByRole('button', { name: 'Lưu thay đổi' });
  await expect(save).toBeEnabled();
  const grant = page.getByRole('checkbox', {
    name: 'tenant.manage',
    exact: true,
  });
  await grant.check();
  // A second client changes the server revision while this editor keeps its draft.
  const updated = await page.evaluate(
    async ({ propertyId, userId }) => {
      const tokens = JSON.parse(sessionStorage.getItem('bhms.auth.tokens.v1')!);
      const url = `/api/v1/properties/${propertyId}/users/${userId}/access`;
      const headers = {
        Authorization: `Bearer ${tokens.accessToken}`,
        'Content-Type': 'application/json',
      };
      const current = await (await fetch(url, { headers })).json();
      const response = await fetch(url, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          accessVersion: current.accessVersion,
          roleId: current.roleId,
          extraCapabilities: current.extraCapabilities,
        }),
      });
      return response.status;
    },
    { propertyId: P, userId: manager },
  );
  expect(updated).toBe(200);
  let writes = 0;
  page.on('request', (request) => {
    if (
      request.method() === 'PUT' &&
      request.url().endsWith(`/users/${manager}/access`)
    )
      writes++;
  });
  await save.click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Bản nháp' }),
  ).toBeVisible();
  await expect(grant).toBeChecked();
  await page.getByRole('button', { name: 'Tải lại dữ liệu' }).click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.getByRole('button', { name: 'Ở lại' }).click();
  await expect(grant).toBeChecked();
  await page.getByRole('button', { name: 'Tải lại dữ liệu' }).click();
  await page.getByRole('button', { name: 'Bỏ thay đổi', exact: true }).click();
  await expect(grant).not.toBeChecked();
  expect(writes).toBe(1);
});
test('self access is protected and global routes cannot be reached by a delegate', async ({
  page,
}) => {
  await signIn(
    page,
    `/app/access/members/${delegate}?propertyId=${P}`,
    'delegate',
  );
  await expect(
    page.getByText('Bạn không thể thay đổi quyền của chính mình.'),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Lưu thay đổi' }),
  ).toBeDisabled();
  await signIn(page, `/app/access/users/${manager}?scope=all`, 'delegate');
  await expect(page.getByText('Không tìm thấy dữ liệu')).toBeVisible();
});
test('keyboard context switch from dirty detail returns to list and removes target', async ({
  page,
}) => {
  await signIn(page, `/app/access/roles/${localRole}?propertyId=${P}`);
  await expect(
    page.getByRole('button', { name: 'Lưu thay đổi' }),
  ).toBeEnabled();
  await page
    .getByRole('checkbox', { name: 'tenant.manage', exact: true })
    .check();
  await page.getByRole('button', { name: /Phạm vi khu trọ:/ }).click();
  const search = page.getByRole('textbox', {
    name: 'Tìm khu trọ theo mã hoặc tên',
  });
  await expect(search).toBeFocused();
  await search.press('ArrowDown');
  await expect(
    page.getByRole('button', { name: 'Tất cả khu trọ', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.getByRole('button', { name: 'Bỏ thay đổi', exact: true }).click();
  await expect(page).toHaveURL(/\/app\/access\?scope=all$/);
  await expect(
    page.getByRole('table', { name: 'Danh sách người dùng' }),
  ).toBeVisible();
});
for (const width of [375, 768, 1024, 1440]) {
  for (const dark of [false, true]) {
    test(`access editor and long Property labels at ${width}px ${dark ? 'dark' : 'light'}`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize({ width, height: 900 });
      await signIn(page, `/app/access/roles/${localRole}?propertyId=${P}`);
      await expect(
        page.getByRole('button', { name: 'Lưu thay đổi' }),
      ).toBeEnabled();
      if (dark) await page.getByRole('button', { name: 'Dark theme' }).click();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await page.screenshot({
        path: testInfo.outputPath(`editor-${width}-${dark}.png`),
        fullPage: true,
      });
      const trigger = page.getByRole('button', { name: /Phạm vi khu trọ:/ });
      await expect(trigger).toBeInViewport();
      await trigger.click();
      await page
        .getByRole('textbox', { name: 'Tìm khu trọ theo mã hoặc tên' })
        .fill('với tên dài');
      const long = page.getByRole('button', {
        name: /B · Khu trọ với tên dài/,
      });
      await expect(long).toBeVisible();
      await long.click();
      await expect(page).toHaveURL(
        /\/app\/access\?propertyId=10000000-0000-4000-8000-000000000002$/,
      );
      await expect(trigger).toContainText('B ·');
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    });
  }
}
