import { expect, test, type Page } from './mock-test';

const P = '10000000-0000-4000-8000-000000000001';
const manager = '00000000-0000-4000-8000-000000000002';
const delegate = '00000000-0000-4000-8000-000000000004';
const localRole = '20000000-0000-4000-8000-000000000004';

const signIn = async (page: Page, path: string, account = 'owner') => {
  await page.goto(path);
  await page.getByLabel('Email', { exact: true }).fill(`${account}@local`);
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
};

test(
  'Owner replacement preserves untouched Property assignment and loaded revision',
  { tag: '@smoke' },
  async ({ page }) => {
    // A controlled clock lets the test pass the notification timeout without sleeping.
    await page.clock.install();
    await signIn(page, `/app/access/users/${manager}?scope=all`);
    await expect(
      page.getByRole('button', { name: 'Lưu thay đổi' }),
    ).toBeDisabled();
    const first = page.getByRole('group', { name: /^Khu trọ 1/ });
    await first.getByText(/^Quyền bổ sung \(\d+\)$/).click();
    await first.getByRole('checkbox', { name: /tenant\.manage/ }).check();
    const sent = page.waitForRequest(
      (request) =>
        request.method() === 'PUT' &&
        request.url().endsWith(`/users/${manager}/access`),
    );
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
    await page.getByRole('button', { name: 'Xác nhận', exact: true }).click();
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
    const toast = page.locator('[data-notification-id]').filter({
      hasText: 'Đã lưu thay đổi.',
    });
    const border = toast.locator('[data-notification-progress]');
    await expect(toast).toHaveAttribute('data-notification-type', 'success');
    const initialWidth = (await border.boundingBox())!.width;
    expect(initialWidth).toBeGreaterThan(0);
    await expect
      .poll(async () => (await border.boundingBox())?.width ?? 0)
      .toBeLessThan(initialWidth);
    await toast.hover();
    await page.screenshot({ path: 'test-results/notification-desktop.png' });
    await page.clock.runFor(3_100);
    await expect(toast).toBeVisible();
    await page.mouse.move(0, 0);
    await expect(toast).toHaveCount(0, { timeout: 4_000 });
  },
);

for (const width of [375, 1280]) {
  test(`login failure notification remains keyboard-accessible at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.clock.install();
    await page.route('**/api/v1/users/login', (route) =>
      route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({
          title: 'Private server message',
          code: 'authentication_required',
        }),
      }),
    );
    await page.goto('/login');
    await page.getByLabel('Email', { exact: true }).fill('owner@local');
    await page.getByLabel('Mật khẩu', { exact: true }).fill('incorrect');
    await page.getByRole('button', { name: 'Đăng nhập' }).click();
    const toast = page.locator('[data-notification-id]');
    await expect(toast.getByRole('alert')).toContainText(
      'Đăng nhập không thành công',
    );
    await expect(page.getByText('Private server message')).toHaveCount(0);
    await expect
      .poll(async () => (await toast.boundingBox())!.x)
      .toBeGreaterThanOrEqual(8);
    await expect
      .poll(async () => {
        const box = (await toast.boundingBox())!;

        return box.x + box.width;
      })
      .toBeLessThanOrEqual(width - 8);
    const close = toast.getByRole('button', { name: 'Đóng thông báo' });
    await expect(page.getByRole('button', { name: 'Đăng nhập' })).toBeEnabled();
    await page.bringToFront();
    await close.focus();
    await expect(close).toBeFocused();
    await page.clock.runFor(3_100);
    await expect(close).toBeFocused();
    await page.screenshot({
      path: `test-results/notification-login-${width}.png`,
    });
    await close.click();
    await expect(toast).toHaveCount(0);
    await expect(page.getByLabel('Email', { exact: true })).toHaveValue(
      'owner@local',
    );
  });
}

test(
  'delegate discovery, local role create/edit/deactivate and immutable name',
  { tag: '@smoke' },
  async ({ page }) => {
    await signIn(page, '/app/access', 'delegate');
    await expect(page).toHaveURL(new RegExp(`propertyId=${P}`));
    await page.getByRole('tab', { name: 'Vai trò', exact: true }).click();
    await page.getByRole('link', { name: 'Tạo vai trò' }).click();
    await expect(
      page.getByRole('button', { name: 'Tạo vai trò' }),
    ).toBeEnabled();
    await page.getByLabel('Tên vai trò').fill('Vai trò browser');
    await page.getByRole('checkbox', { name: /property\.read/ }).check();
    await page.getByRole('button', { name: 'Tạo vai trò' }).click();
    await expect(page).toHaveURL(/\/access\/roles\/[a-f\d-]+\?propertyId=/);
    await expect(page.getByLabel('Tên vai trò')).toHaveAttribute(
      'readonly',
      '',
    );
    await expect(
      page.getByRole('button', { name: 'Lưu thay đổi' }),
    ).toBeDisabled();
    await page.getByRole('checkbox', { name: /tenant\.read/ }).check();
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
    await expect(
      page.getByText('Đã lưu thay đổi.', { exact: true }),
    ).toBeVisible();
    await page.getByRole('switch', { name: 'Vai trò hoạt động' }).click();
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
    await expect(
      page.getByRole('alertdialog', {
        name: /Ngưng hoạt động vai trò Vai trò browser/,
      }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Xác nhận', exact: true }).click();
    await expect(
      page.getByRole('switch', { name: 'Vai trò hoạt động' }),
    ).toHaveAttribute('aria-checked', 'false');
  },
);

test('conflict notification retains the draft and blocks replay without recovery controls', async ({
  page,
}) => {
  await signIn(
    page,
    `/app/access/members/${manager}?propertyId=${P}`,
    'delegate',
  );
  const save = page.getByRole('button', { name: 'Lưu thay đổi' });
  await expect(save).toBeDisabled();
  await page.getByText(/^Quyền bổ sung \(\d+\)$/).click();
  const grant = page.getByRole('checkbox', {
    name: /tenant\.manage/,
    exact: true,
  });
  await expect(grant).toBeEnabled();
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
    page.getByRole('region', { name: 'Khôi phục dữ liệu' }),
  ).toHaveCount(0);
  await expect(grant).toBeChecked();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Dữ liệu đã thay đổi' }),
  ).toHaveCount(0, { timeout: 4_000 });
  await expect(
    page.getByRole('region', { name: 'Khôi phục dữ liệu' }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Tải lại dữ liệu' }),
  ).toHaveCount(0);
  await expect(save).toBeDisabled();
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
  ).toBeDisabled();
  await expect(
    page.getByRole('checkbox', { name: /tenant\.manage/ }),
  ).toBeEnabled();
  await page.getByRole('checkbox', { name: /tenant\.manage/ }).check();
  await page.getByRole('combobox', { name: /Phạm vi khu trọ:/ }).click();
  await expect(
    page.getByRole('option', { name: 'Tất cả khu trọ', exact: true }),
  ).toBeVisible();
  await page
    .getByRole('option', { name: 'Tất cả khu trọ', exact: true })
    .click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.getByRole('button', { name: 'Bỏ thay đổi', exact: true }).click();
  await expect(page).toHaveURL(/\/app\/access\?scope=all$/);
  await expect(
    page.getByRole('table', { name: 'Danh sách người dùng' }),
  ).toBeVisible();
});

const signInAgain = async (page: Page) => {
  await page.getByLabel('Email', { exact: true }).fill('owner@local');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
};

// The legacy dark preference must be ignored: the app has a single light theme.
const applyLegacyDarkPreference = async (page: Page) => {
  await page.evaluate(() => localStorage.setItem('bhms.ui.theme.v1', 'dark'));
  await page.reload();
  await signInAgain(page);
  await expect(
    page.getByRole('button', { name: 'Lưu thay đổi' }),
  ).toBeDisabled();
  await expect(
    page.getByRole('switch', { name: 'Vai trò hoạt động' }),
  ).toBeEnabled();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
};

const themes = {
  light: async () => {},
  'legacy dark preference': applyLegacyDarkPreference,
};

for (const width of [375, 768, 1024, 1440]) {
  for (const [theme, applyTheme] of Object.entries(themes)) {
    test(`access editor and long Property labels at ${width}px ${theme}`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize({ width, height: 900 });
      await signIn(page, `/app/access/roles/${localRole}?propertyId=${P}`);
      await expect(
        page.getByRole('button', { name: 'Lưu thay đổi' }),
      ).toBeDisabled();
      await expect(
        page.getByRole('switch', { name: 'Vai trò hoạt động' }),
      ).toBeEnabled();

      await applyTheme(page);

      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await page.screenshot({
        path: testInfo.outputPath(
          `editor-${width}-${theme.replaceAll(' ', '-')}.png`,
        ),
        fullPage: true,
      });
      const trigger = page.getByRole('combobox', { name: /Phạm vi khu trọ:/ });
      await expect(trigger).toBeInViewport();
      await trigger.click();
      const long = page.getByRole('option', {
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
