import { expect, test, type Page } from './mock-test';

// Synthetic credentials only. Disable trace/video capture for all credential scenarios.
test.use({ trace: 'off', video: 'off', screenshot: 'off' });
const manager = '00000000-0000-4000-8000-000000000002';
const owner = '00000000-0000-4000-8000-000000000001';
const P = '10000000-0000-4000-8000-000000000001';
const signIn = async (page: Page, path: string, account = 'owner') => {
  await page.goto(path);
  await page.getByLabel('Email', { exact: true }).fill(`${account}@local`);
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
};
const reason = async (page: Page, text = 'Synthetic administration check') =>
  page.getByLabel('Lý do', { exact: true }).fill(text);

test('list search, profile no-op, successful edit, and list return state', async ({
  page,
}) => {
  const writes: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'PUT')
      writes.push(new URL(request.url()).pathname);
  });
  await signIn(page, '/app/users?scope=all&q=Quản');
  const table = page.getByRole('table', { name: 'Danh sách tài khoản' });
  const primary = table.getByRole('link', { name: /^Quản lý khu trọ/ });
  const eyeAction = table.getByRole('link', {
    name: 'Xem tài khoản Quản lý khu trọ',
    exact: true,
  });
  const href = await primary.getAttribute('href');
  await expect(eyeAction).toHaveAttribute('href', href!);
  await primary.click();
  await expect(page.getByText('manager@local', { exact: true })).toBeVisible();
  await page
    .getByRole('button', { name: 'Chỉnh sửa hồ sơ', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Lưu thông tin', exact: true }),
  ).toBeDisabled();
  await page.getByLabel('Lý do chỉnh sửa').fill('Reason only');
  await expect(
    page.getByRole('button', { name: 'Lưu thông tin', exact: true }),
  ).toBeDisabled();
  await page
    .getByRole('form', { name: 'Chỉnh sửa hồ sơ' })
    .evaluate((form: HTMLFormElement) => form.requestSubmit());
  expect(writes).toHaveLength(0);
  await page.getByLabel('Tên hiển thị').fill('Updated synthetic manager');
  await page
    .getByRole('button', { name: 'Lưu thông tin', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Chỉnh sửa hồ sơ', exact: true }),
  ).toBeVisible();
  expect(writes).toEqual([`/api/v1/users/${manager}`]);
  await page
    .getByRole('link', { name: 'Quay lại danh sách', exact: true })
    .click();
  await expect(page).toHaveURL(/\/app\/users\?scope=all&q=Qu%E1%BA%A3n$/);
});

test('stale profile preserves draft until explicit reload', async ({
  page,
}) => {
  await signIn(page, `/app/users/${manager}?scope=all`);
  await page
    .getByRole('button', { name: 'Chỉnh sửa hồ sơ', exact: true })
    .click();
  await page.getByLabel('Tên hiển thị').fill('Retained draft');
  await page.getByLabel('Lý do chỉnh sửa').fill('Stale check');
  // A second synthetic editor changes the target's revision through the same MSW API.
  expect(
    await page.evaluate(async (id) => {
      const { accessToken } = JSON.parse(
        sessionStorage.getItem('bhms.auth.tokens.v1')!,
      );
      const headers = {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      };
      const url = `/api/v1/users/${id}`;
      const account = await (await fetch(url, { headers })).json();
      return (
        await fetch(url, {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            accessVersion: account.accessVersion,
            displayName: account.displayName,
            reason: 'Synthetic concurrent editor',
          }),
        })
      ).status;
    }, manager),
  ).toBe(200);
  await page
    .getByRole('button', { name: 'Lưu thông tin', exact: true })
    .click();
  await expect(page.locator('[data-notification-id]')).toContainText(
    'Dữ liệu đã thay đổi',
  );
  await expect(page.getByLabel('Tên hiển thị')).toHaveValue('Retained draft');
  await expect(
    page.getByRole('button', { name: 'Lưu thông tin', exact: true }),
  ).toBeDisabled();
  await page
    .getByRole('button', { name: 'Đóng thông báo', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Tải lại tài khoản', exact: true })
    .click();
  await page.getByRole('button', { name: 'Bỏ thay đổi', exact: true }).click();
  await expect(page.getByLabel('Tên hiển thị')).toHaveValue('Quản lý khu trọ');
});

test('lifecycle and inactive-target password reset preserve account status and clear credentials', async ({
  page,
}) => {
  await signIn(page, `/app/users/${manager}?scope=all`);
  await page
    .getByRole('button', { name: 'Ngưng tài khoản', exact: true })
    .click();
  await reason(page);
  await page.getByRole('checkbox', { name: /Tôi xác nhận/ }).check();
  await page
    .getByRole('button', { name: 'Xác nhận ngưng tài khoản', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Kích hoạt lại', exact: true }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Đặt lại mật khẩu', exact: true })
    .click();
  await page
    .getByLabel('Mật khẩu mới', { exact: true })
    .fill('Synthetic-New-123!');
  await page
    .getByLabel('Xác nhận mật khẩu mới', { exact: true })
    .fill('Synthetic-New-123!');
  await reason(page);
  await page.getByRole('checkbox', { name: /Tôi xác nhận/ }).check();
  await page
    .getByRole('button', { name: 'Xác nhận đặt lại mật khẩu', exact: true })
    .click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Kích hoạt lại', exact: true }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Đặt lại mật khẩu', exact: true })
    .click();
  await expect(page.getByLabel('Mật khẩu mới', { exact: true })).toHaveValue(
    '',
  );
  await page.getByRole('button', { name: 'Hủy', exact: true }).click();
  await page
    .getByRole('button', { name: 'Kích hoạt lại', exact: true })
    .click();
  await reason(page);
  await page.getByRole('checkbox', { name: /Tôi xác nhận/ }).check();
  await page
    .getByRole('button', { name: 'Xác nhận kích hoạt lại', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Ngưng tài khoản', exact: true }),
  ).toBeVisible();
});

test('self profile remains editable and self lifecycle/reset actions are absent', async ({
  page,
}) => {
  await signIn(page, `/app/users/${owner}?scope=all`);
  await page
    .getByRole('button', { name: 'Chỉnh sửa hồ sơ', exact: true })
    .click();
  await page.getByLabel('Tên hiển thị').fill('Synthetic Owner');
  await page.getByLabel('Lý do chỉnh sửa').fill('Profile only');
  await page
    .getByRole('button', { name: 'Lưu thông tin', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Tài khoản: Synthetic Owner' }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Ngưng tài khoản', exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Đặt lại mật khẩu', exact: true }),
  ).toHaveCount(0);
});

test('staff onboarding uses scoped roles and a secret-free review, with one final create', async ({
  page,
}) => {
  let creates = 0;
  page.on('request', (request) => {
    if (
      request.method() === 'POST' &&
      new URL(request.url()).pathname === '/api/v1/users'
    )
      creates++;
  });
  await signIn(page, '/app/users/new?scope=all');
  await page.getByLabel('Email đăng nhập').fill('synthetic-new@example.test');
  await page.getByLabel('Tên hiển thị').fill('Synthetic staff');
  await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
  await page.getByLabel('Mật khẩu ban đầu').fill('Synthetic-New-123!');
  await page
    .getByLabel('Xác nhận mật khẩu', { exact: true })
    .fill('Synthetic-New-123!');
  await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
  await page.getByRole('button', { name: 'Thêm khu trọ', exact: true }).click();
  await page.getByLabel('Khu trọ 1', { exact: true }).click();
  await page.getByRole('button', { name: /AN-BINH|An Bình/ }).click();
  await page.getByLabel('Vai trò tại khu trọ 1', { exact: true }).click();
  await page.getByRole('option', { name: 'Manager', exact: true }).click();
  await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
  await expect(
    page.getByText('Xác nhận tài khoản mới', { exact: true }),
  ).toBeVisible();
  await expect(page.locator('input[type=password]')).toHaveCount(0);
  await expect(
    page.getByText('Synthetic-New-123!', { exact: true }),
  ).toHaveCount(0);
  expect(creates).toBe(0);
  await page.getByLabel('Lý do tạo tài khoản').fill('Synthetic onboarding');
  await page
    .getByRole('button', { name: 'Tạo tài khoản', exact: true })
    .dblclick();
  await expect(
    page.getByText('synthetic-new@example.test', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Synthetic staff', exact: true }),
  ).toBeVisible();
  expect(creates).toBe(1);
});

test('all active accounts can change own password, errors clear secrets, and 204 requires login', async ({
  page,
}) => {
  await signIn(page, `/app/access?propertyId=${P}`, 'delegate');
  await page.getByRole('button', { name: /Tài khoản:/ }).click();
  await page
    .getByRole('menuitem', { name: 'Đổi mật khẩu', exact: true })
    .click();
  await page
    .getByLabel('Mật khẩu mới', { exact: true })
    .fill('Synthetic-discard-123!');
  await page.getByRole('button', { name: 'Hủy', exact: true }).click();
  await page.getByRole('button', { name: 'Ở lại', exact: true }).click();
  await expect(page.getByLabel('Mật khẩu mới', { exact: true })).toHaveValue(
    'Synthetic-discard-123!',
  );
  await page.getByRole('button', { name: 'Hủy', exact: true }).click();
  await page.getByRole('button', { name: 'Bỏ thay đổi', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: /Tài khoản:/ }).click();
  await page
    .getByRole('menuitem', { name: 'Đổi mật khẩu', exact: true })
    .click();
  await expect(page.getByLabel('Mật khẩu mới', { exact: true })).toHaveValue(
    '',
  );
  await page
    .getByLabel('Mật khẩu hiện tại', { exact: true })
    .fill('wrong-synthetic');
  await page
    .getByLabel('Mật khẩu mới', { exact: true })
    .fill('Synthetic-New-123!');
  await page
    .getByLabel('Xác nhận mật khẩu mới', { exact: true })
    .fill('Synthetic-New-123!');
  await page
    .getByRole('button', { name: 'Xác nhận đổi mật khẩu', exact: true })
    .click();
  await expect(
    page.getByLabel('Mật khẩu hiện tại', { exact: true }),
  ).toHaveValue('');
  await expect(
    page.getByText('Mật khẩu hiện tại không đúng.', { exact: true }).last(),
  ).toBeVisible();
  await page.getByLabel('Mật khẩu hiện tại', { exact: true }).fill('demo');
  await page
    .getByLabel('Mật khẩu mới', { exact: true })
    .fill('Synthetic-New-123!');
  await page
    .getByLabel('Xác nhận mật khẩu mới', { exact: true })
    .fill('Synthetic-New-123!');
  await page
    .getByRole('button', { name: 'Xác nhận đổi mật khẩu', exact: true })
    .click();
  await expect(page).toHaveURL(/\/login\?passwordChanged=1$/);
  await expect(
    page.getByText('Đã đổi mật khẩu. Vui lòng đăng nhập lại.'),
  ).toBeVisible();
});

for (const width of [375, 768, 1440]) {
  test(`account forms, keyboard errors, and review reflow at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await signIn(page, `/app/users/${manager}?scope=all`);
    await page
      .getByRole('button', { name: 'Chỉnh sửa hồ sơ', exact: true })
      .click();
    await expect(page.getByLabel('Tên hiển thị')).toBeVisible();
    await page.getByLabel('Tên hiển thị').fill('Synthetic responsive account');
    await page
      .getByRole('button', { name: 'Lưu thông tin', exact: true })
      .click();
    await expect(page.getByLabel('Lý do chỉnh sửa')).toBeFocused();
    await expect(page.getByLabel('Lý do chỉnh sửa')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    await expect(page.locator('form [role=alert]')).toHaveCount(1);
    await expect(
      page.getByText('Kiểm tra thông tin trước khi tiếp tục'),
    ).toHaveCount(0);
    await expect(page.locator('[data-notification-id]')).toHaveCount(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: testInfo.outputPath(`detail-${width}.png`),
      fullPage: true,
    });
    await page.getByRole('button', { name: 'Tài khoản: Chủ hệ thống' }).click();
    await page
      .getByRole('menuitem', { name: 'Đổi mật khẩu', exact: true })
      .click();
    await expect(
      page.getByRole('dialog', { name: 'Đổi mật khẩu', exact: true }),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(
      page.getByRole('button', { name: 'Tài khoản: Chủ hệ thống' }),
    ).toBeFocused();
    await page
      .getByRole('link', { name: 'Quay lại danh sách', exact: true })
      .click();
    // The profile draft still exists after cancelling the unrelated password dialog.
    await page
      .getByRole('button', { name: 'Bỏ thay đổi', exact: true })
      .click();
    await page
      .getByRole('link', { name: 'Tạo người dùng', exact: true })
      .click();
    await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
    await expect(page.getByLabel('Email đăng nhập')).toBeFocused();
    await expect(page.locator('form [role=alert]')).toHaveCount(2);
    await expect(
      page.getByText('Kiểm tra thông tin trước khi tiếp tục'),
    ).toHaveCount(0);
    await expect(page.locator('[data-notification-id]')).toHaveCount(0);
    await page.getByLabel('Email đăng nhập').fill('responsive@example.test');
    await page.getByLabel('Tên hiển thị').fill('Synthetic responsive owner');
    await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.getByLabel('Mật khẩu ban đầu').fill('Synthetic-New-123!');
    await page
      .getByLabel('Xác nhận mật khẩu', { exact: true })
      .fill('Synthetic-New-123!');
    await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
    await page
      .getByRole('checkbox', { name: 'Owner toàn hệ thống', exact: true })
      .check();
    await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
    await expect(page.locator('input[type=password]')).toHaveCount(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: testInfo.outputPath(`review-${width}.png`),
      fullPage: true,
    });
    if (width === 1440) {
      await page.setViewportSize({ width: 720, height: 450 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await page.screenshot({
        path: testInfo.outputPath('review-200-percent-reflow.png'),
        fullPage: true,
      });
    }
  });
}
