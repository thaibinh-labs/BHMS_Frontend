import type { TestInfo } from '@playwright/test';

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

test(
  'list search, profile no-op, successful edit, and list return state',
  { tag: '@smoke' },
  async ({ page }) => {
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
    await expect(
      page.getByText('manager@local', { exact: true }),
    ).toBeVisible();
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
  },
);

test('stale profile preserves draft without inline recovery', async ({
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
  await expect(
    page.getByRole('button', { name: 'Tải lại tài khoản', exact: true }),
  ).toHaveCount(0);
  await expect(page.getByLabel('Tên hiển thị')).toHaveValue('Retained draft');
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

test(
  'staff onboarding uses scoped roles and a secret-free review, with one final create',
  { tag: '@smoke' },
  async ({ page }) => {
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
    await page
      .getByLabel('Mật khẩu ban đầu', { exact: true })
      .fill('Synthetic-New-123!');
    await page
      .getByLabel('Xác nhận mật khẩu', { exact: true })
      .fill('Synthetic-New-123!');
    await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
    await page
      .getByRole('button', { name: 'Thêm khu trọ', exact: true })
      .click();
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
  },
);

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
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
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

// Browser zoom at 200% on a 1440px screen gives a 720px CSS viewport.
const checkReviewReflow = async (
  page: Page,
  width: number,
  testInfo: TestInfo,
) => {
  if (width !== 1440) return;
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
};

for (const width of [375, 768, 1440, 1920]) {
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
    await expect(page.getByText('Tạo người dùng', { exact: true })).toHaveCount(
      0,
    );
    await expect(
      page.getByRole('tab', { name: 'Tài khoản', exact: true }),
    ).toHaveAttribute('aria-selected', 'true');
    await expect(
      page.getByRole('tab', { name: 'Xác nhận', exact: true }),
    ).toBeDisabled();
    const accountForm = await page
      .getByRole('form', { name: 'Thiết lập tài khoản' })
      .boundingBox();
    const footer = await page
      .getByRole('group', { name: 'Thao tác biểu mẫu' })
      .boundingBox();
    const emailBox = await page
      .getByLabel('Email đăng nhập', { exact: true })
      .boundingBox();
    const nameBox = await page
      .getByLabel('Tên hiển thị', { exact: true })
      .boundingBox();
    expect(Math.abs(footer!.x - accountForm!.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(footer!.width - accountForm!.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(emailBox!.x - accountForm!.x)).toBeLessThanOrEqual(1);
    expect(
      Math.abs(
        nameBox!.x + nameBox!.width - accountForm!.x - accountForm!.width,
      ),
    ).toBeLessThanOrEqual(1);
    // Horizontal connectors remain centered at every viewport width.
    await expect(
      page.getByRole('tablist', { name: 'Các bước tạo tài khoản' }),
    ).toHaveAttribute('aria-orientation', 'horizontal');
    const indicators = page.locator('[data-slot="stepper-indicator"]');
    const connectors = page.locator('[data-slot="wizard-connector"]');
    await expect(connectors).toHaveCount(2);

    for (let index = 0; index < 2; index++) {
      const first = await indicators.nth(index).boundingBox();
      const next = await indicators.nth(index + 1).boundingBox();
      const line = await connectors.nth(index).boundingBox();
      expect(first).not.toBeNull();
      expect(next).not.toBeNull();
      expect(line).not.toBeNull();
      const axis = {
        along: 'x',
        across: 'y',
        length: 'width',
        thickness: 'height',
      } as const;
      expect(
        Math.abs(
          line![axis.across] +
            line![axis.thickness] / 2 -
            first![axis.across] -
            first![axis.thickness] / 2,
        ),
      ).toBeLessThanOrEqual(1);
      expect(
        Math.abs(line![axis.along] - first![axis.along] - first![axis.length]),
      ).toBeLessThanOrEqual(1);
      expect(
        Math.abs(line![axis.along] + line![axis.length] - next![axis.along]),
      ).toBeLessThanOrEqual(1);
    }

    await page.screenshot({
      path: testInfo.outputPath(`account-${width}.png`),
      fullPage: true,
      animations: 'disabled',
    });
    await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
    await expect(
      page.getByLabel('Email đăng nhập', { exact: true }),
    ).toBeFocused();
    await expect(page.locator('form [role=alert]')).toHaveCount(4);
    await expect(page.locator('[data-notification-id]')).toHaveCount(0);
    await page
      .getByLabel('Email đăng nhập', { exact: true })
      .fill('responsive@example.test');
    await page
      .getByLabel('Tên hiển thị', { exact: true })
      .fill('Synthetic responsive staff');
    await page
      .getByLabel('Mật khẩu ban đầu', { exact: true })
      .fill('Synthetic-New-123!');
    await page
      .getByRole('button', { name: 'Hiện mật khẩu ban đầu', exact: true })
      .click();
    await expect(
      page.getByLabel('Mật khẩu ban đầu', { exact: true }),
    ).toHaveAttribute('type', 'text');
    await page
      .getByRole('button', { name: 'Ẩn mật khẩu ban đầu', exact: true })
      .click();
    await page
      .getByLabel('Xác nhận mật khẩu', { exact: true })
      .fill('Mismatch');
    await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
    await expect(
      page.getByLabel('Xác nhận mật khẩu', { exact: true }),
    ).toBeFocused();
    await page
      .getByLabel('Xác nhận mật khẩu', { exact: true })
      .fill('Synthetic-New-123!');
    await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
    await expect(
      page.getByText('Chưa có khu trọ được phân quyền', { exact: true }),
    ).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: testInfo.outputPath(`access-empty-${width}.png`),
      fullPage: true,
      animations: 'disabled',
    });
    await page
      .getByRole('button', { name: 'Thêm khu trọ', exact: true })
      .click();
    await page.getByLabel('Khu trọ 1', { exact: true }).click();
    await page.getByRole('button', { name: /AN-BINH|An Bình/ }).click();
    await page.getByLabel('Vai trò tại khu trọ 1', { exact: true }).click();
    await page.getByRole('option', { name: 'Manager', exact: true }).click();
    await expect(
      page.getByText(
        /Từ vai trò: 6 · Bổ sung: 0 · Hiệu lực: 6|6 quyền hiệu lực tại khu trọ/,
      ),
    ).toBeVisible();
    await page
      .getByRole('radio', { name: 'Owner toàn hệ thống', exact: true })
      .check();
    await page
      .getByRole('radio', { name: 'Theo khu trọ', exact: true })
      .check();
    await expect(
      page.getByLabel('Vai trò tại khu trọ 1', { exact: true }),
    ).toContainText('Manager');
    await expect(
      page.getByText(
        /Từ vai trò: 6 · Bổ sung: 0 · Hiệu lực: 6|6 quyền hiệu lực tại khu trọ/,
      ),
    ).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: testInfo.outputPath(`access-${width}.png`),
      fullPage: true,
      animations: 'disabled',
    });
    await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
    await expect(page.locator('input[type=password]')).toHaveCount(0);
    await page
      .getByRole('button', { name: 'Sửa tài khoản', exact: true })
      .click();
    await expect(
      page.getByLabel('Mật khẩu ban đầu', { exact: true }),
    ).toHaveValue('Synthetic-New-123!');
    await page
      .getByLabel('Tên hiển thị', { exact: true })
      .fill('Synthetic edited staff');
    await page
      .getByRole('button', { name: 'Trở lại xác nhận', exact: true })
      .click();
    await expect(
      page.getByText('Synthetic edited staff', { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(
        /Từ vai trò: 6 · Bổ sung: 0 · Hiệu lực: 6|6 quyền hiệu lực tại khu trọ/,
      ),
    ).toBeVisible();
    await page.getByLabel('Lý do tạo tài khoản', { exact: true }).focus();
    await expect
      .poll(async () => {
        const field = await page
          .getByLabel('Lý do tạo tài khoản', { exact: true })
          .boundingBox();
        const footer = await page
          .getByRole('group', { name: 'Thao tác biểu mẫu', exact: true })
          .boundingBox();

        return Boolean(
          field &&
            footer &&
            field.y >= 64 &&
            field.y + field.height <= footer.y,
        );
      })
      .toBe(true);
    const back = await page
      .getByRole('button', { name: 'Bước trước', exact: true })
      .boundingBox();
    const create = await page
      .getByRole('button', { name: 'Tạo tài khoản', exact: true })
      .boundingBox();
    expect(
      back &&
        create &&
        (back.y + back.height <= create.y || back.x + back.width <= create.x),
    ).toBe(true);
    const form = await page
      .getByRole('form', { name: 'Thiết lập tài khoản' })
      .boundingBox();
    expect(form?.width).toBeLessThanOrEqual(1280);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: testInfo.outputPath(`review-${width}.png`),
      fullPage: true,
      animations: 'disabled',
    });

    await checkReviewReflow(page, width, testInfo);
  });
}

test('permission assignments preserve explicit grants and support duplicate prevention, undo, and property-change confirmation', async ({
  page,
}) => {
  await signIn(page, '/app/users/new?scope=all');
  await page
    .getByLabel('Email đăng nhập', { exact: true })
    .fill('multi-property@example.test');
  await page
    .getByLabel('Tên hiển thị', { exact: true })
    .fill('Synthetic multi-property staff');
  await page
    .getByLabel('Mật khẩu ban đầu', { exact: true })
    .fill('Synthetic-New-123!');
  await page
    .getByLabel('Xác nhận mật khẩu', { exact: true })
    .fill('Synthetic-New-123!');
  await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
  await page.getByRole('button', { name: 'Thêm khu trọ', exact: true }).click();
  await page.getByLabel('Khu trọ 1', { exact: true }).click();
  await page.getByRole('button', { name: /An Bình/ }).click();
  await page.getByLabel('Vai trò tại khu trọ 1', { exact: true }).click();
  await page
    .getByRole('option', { name: 'Tra cứu khu trọ', exact: true })
    .click();
  await page.getByText(/^Quyền bổ sung \(0\)$/).click();
  await page
    .getByRole('group', { name: 'Hóa đơn', exact: true })
    .getByRole('checkbox', { name: /invoice\.read/ })
    .check();
  await page.getByLabel('Vai trò tại khu trọ 1', { exact: true }).click();
  await page.getByRole('option', { name: 'Manager', exact: true }).click();
  await expect(
    page.getByText(/1 quyền bổ sung đã có từ vai trò/),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Thêm khu trọ', exact: true }).click();
  await page.getByLabel('Khu trọ 2', { exact: true }).click();
  await expect(
    page.getByRole('button', { name: /An Bình.*Đã chọn/ }),
  ).toBeDisabled();
  await page.getByRole('button', { name: /tên dài/ }).click();
  await page.getByLabel('Vai trò tại khu trọ 2', { exact: true }).click();
  await page.getByRole('option', { name: 'Manager', exact: true }).click();
  await page.getByRole('button', { name: 'Gỡ khu trọ 1', exact: true }).click();
  await expect(
    page.getByLabel('Vai trò tại khu trọ 1', { exact: true }),
  ).toContainText('Manager');
  await page.getByRole('button', { name: 'Hoàn tác', exact: true }).click();
  await page.getByText(/^Quyền bổ sung \(1\)$/).click();
  await expect(
    page.getByText(/1 quyền bổ sung đã có từ vai trò/),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Gỡ khu trọ 2', exact: true }).click();
  await page.getByLabel('Khu trọ 1', { exact: true }).click();
  await page.getByRole('button', { name: /tên dài/ }).click();
  await expect(
    page.getByRole('alertdialog', { name: 'Đổi khu trọ được phân quyền?' }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Giữ khu trọ hiện tại', exact: true })
    .click();
  await expect(
    page.getByLabel('Vai trò tại khu trọ 1', { exact: true }),
  ).toContainText('Manager');
  await page.getByLabel('Khu trọ 1', { exact: true }).click();
  await page.getByRole('button', { name: /tên dài/ }).click();
  await page.getByRole('button', { name: 'Đổi khu trọ', exact: true }).click();
  await expect(
    page.getByLabel('Vai trò tại khu trọ 1', { exact: true }),
  ).toContainText('Chọn vai trò');
  await expect(page.getByText(/1 quyền bổ sung đã có từ vai trò/)).toHaveCount(
    0,
  );
});
