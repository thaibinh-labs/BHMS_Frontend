import { expect, test, type Page } from './mock-test';

test.use({ trace: 'off', video: 'off', screenshot: 'off' });
const P = '10000000-0000-4000-8000-000000000001';
const target = '00000000-0000-4000-8000-000000000002';

const signIn = async (page: Page, path = '/app', account = 'owner') => {
  await page.goto(path);
  await page.getByLabel('Email', { exact: true }).fill(`${account}@local`);
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
};

const nav = async (page: Page) => {
  const trigger = page.getByRole('button', { name: 'Mở điều hướng' });
  if (await trigger.isVisible()) await trigger.click();

  return page.getByRole('navigation', { name: 'Điều hướng chính' });
};

const semantics = async (page: Page, title: string) => {
  await expect(page).toHaveTitle(`${title} | BHMS`);
  await expect(page.getByRole('main')).toHaveCount(1);
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
};

for (const width of [320, 768, 1440]) {
  test(`five unavailable modules retain page semantics and boundaries at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const requests: string[] = [];
    page.on('request', (request) => {
      const path = new URL(request.url()).pathname;
      if (path.startsWith('/api/'))
        requests.push(`${request.method()} ${path}`);
    });
    await signIn(page, '/app', 'cashier');
    await semantics(page, 'Tổng quan và báo cáo');

    for (const title of [
      'Người thuê và lưu trú',
      'Hợp đồng và tiền cọc',
      'Điện nước và dịch vụ',
      'Hóa đơn, thanh toán và công nợ',
    ]) {
      await (await nav(page))
        .getByRole('link', { name: title, exact: true })
        .click();
      await semantics(page, title);
      await expect(
        page.getByText('Chưa sẵn sàng', { exact: true }),
      ).toBeVisible();
      const crumbs = page.getByRole('navigation', { name: 'Đường dẫn trang' });
      await expect(crumbs.getByRole('button')).toHaveCount(0);
      await expect(crumbs.getByRole('link', { name: 'Trang chủ' })).toHaveCount(
        1,
      );
      await expect(page.getByRole('dialog')).toHaveCount(0);
    }

    for (const request of requests) {
      expect(
        /^POST \/api\/v1\/users\/(?:login|refresh)$|^GET \/api\/v1\/users\/me$|^GET \/api\/v1\/properties(?:\/[a-f\d-]+(?:\/access)?)?$/.test(
          request,
        ),
      ).toBe(true);
    }
  });
  test(`root redirect and standalone 404 are usable at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page).toHaveURL(/\/login$/);
    await semantics(page, 'Đăng nhập');
    await expect(page.getByRole('banner')).toHaveCount(0);
    await expect(
      page.getByText('Dữ liệu mô phỏng - chỉ dùng để xem giao diện.', {
        exact: true,
      }),
    ).toHaveCount(1);
    await page.goto('/app/unknown-route');
    await semantics(page, 'Không tìm thấy trang');
    await page.screenshot({
      path: testInfo.outputPath(`recovery-${width}.png`),
    });
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    await expect(page.getByRole('banner')).toHaveCount(0);
    await page.keyboard.press('Tab');
    await expect(
      page.getByRole('link', { name: 'Về trang đăng nhập' }),
    ).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/login$/);
  });
}

test('Audit reads authorized global and Property history and denies ungranted staff', async ({
  page,
}) => {
  const audit: string[] = [];
  page.on('request', (request) => {
    if (
      new URL(request.url()).pathname.startsWith('/api/') &&
      new URL(request.url()).pathname.includes('/audit')
    )
      audit.push(request.url());
  });
  await signIn(page, '/app/audit?scope=all');
  await semantics(page, 'Nhật ký');
  await expect(page.getByLabel('Phạm vi nhật ký')).toHaveText(
    'Quản trị toàn hệ thống',
  );
  const picker = page.getByRole('combobox', { name: /Phạm vi khu trọ:/ });
  await picker.click();
  await page.getByRole('option', { name: /Khu trọ An Bình/ }).click();
  await expect(page).toHaveURL(new RegExp(`propertyId=${P}`));
  await expect(page.getByLabel('Phạm vi nhật ký')).toContainText('An Bình');
  await expect(
    page.getByRole('table', { name: 'Lịch sử thao tác' }),
  ).toBeVisible();
  await picker.focus();
  await picker.press('Enter');
  await page.keyboard.press('Escape');
  await expect(picker).toBeFocused();
  expect(audit.length).toBeGreaterThan(0);
  const authorizedRequests = audit.length;
  await signIn(page, '/app/audit', 'cashier');
  await semantics(page, 'Nhật ký');
  await expect(
    page.getByText('Không có quyền truy cập', { exact: true }),
  ).toBeVisible();
  await expect(page.getByText('Nhật ký chưa khả dụng')).toHaveCount(0);
  expect(audit).toHaveLength(authorizedRequests);
});

const pauseWrite = (page: Page, path: string) =>
  page.evaluate(async (path) => {
    const browserModule = '/src/testing/mocks/browser.ts';
    const mswModule = '/node_modules/.vite/deps/msw.js';
    const { worker } = await import(/* @vite-ignore */ browserModule);
    const { http, HttpResponse } = await import(/* @vite-ignore */ mswModule);
    const gate = new Promise<void>((resolve) =>
      window.addEventListener('remaining-surface-release', () => resolve(), {
        once: true,
      }),
    );
    worker.use(
      http.post(`*${path}`, async () => {
        window.dispatchEvent(new Event('remaining-surface-write'));
        await gate;

        return HttpResponse.json(
          { status: 500, code: 'unexpected_error' },
          { status: 500 },
        );
      }),
    );
  }, path);

const releaseWrite = (page: Page) =>
  page.evaluate(() =>
    window.dispatchEvent(new Event('remaining-surface-release')),
  );

test('own password locks dismissal while pending, clears secrets after failure, and returns focus', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await signIn(page, `/app/access?propertyId=${P}`, 'delegate');
  const account = page.getByRole('button', { name: /Tài khoản:/ });
  await account.click();
  await page
    .getByRole('menuitem', { name: 'Đổi mật khẩu', exact: true })
    .click();
  await expect(
    page.getByLabel('Mật khẩu hiện tại', { exact: true }),
  ).toBeEnabled();
  await page.evaluate(() => {
    document.documentElement.dataset.passwordWrites = '0';
    window.addEventListener('remaining-surface-write', () => {
      const root = document.documentElement;
      root.dataset.passwordWrites = String(
        Number(root.dataset.passwordWrites) + 1,
      );
    });
  });
  await pauseWrite(page, '/api/v1/users/change-password');
  await page.getByLabel('Mật khẩu hiện tại', { exact: true }).fill('demo');
  await page
    .getByLabel('Mật khẩu mới', { exact: true })
    .fill('Synthetic-Secret-123!');
  await page
    .getByLabel('Xác nhận mật khẩu mới', { exact: true })
    .fill('Synthetic-Secret-123!');
  const confirm = page.getByRole('button', {
    name: 'Xác nhận đổi mật khẩu',
    exact: true,
  });
  await confirm.click();
  await expect(page.locator('html')).toHaveAttribute(
    'data-password-writes',
    '1',
  );
  await expect(confirm).toBeDisabled();
  await expect(confirm).toHaveAttribute('aria-busy', 'true');
  await expect(
    page.getByRole('button', { name: 'Hủy', exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Đóng hộp thoại' }),
  ).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(1);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await releaseWrite(page);
  await expect(
    page.getByLabel('Mật khẩu hiện tại', { exact: true }),
  ).toHaveValue('');
  await expect(page.getByLabel('Mật khẩu mới', { exact: true })).toHaveValue(
    '',
  );
  await expect(
    page.getByLabel('Xác nhận mật khẩu mới', { exact: true }),
  ).toHaveValue('');
  await expect(
    page.getByRole('button', { name: 'Tải lại dữ liệu' }),
  ).toHaveCount(0);
  await page.getByRole('button', { name: 'Hủy', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(account).toBeFocused();
  await expect(page.locator('html')).toHaveAttribute(
    'data-password-writes',
    '1',
  );
});

test('lifecycle confirmation is a draft; pending action keeps its label and blocks close', async ({
  page,
}) => {
  await signIn(page, `/app/users/${target}?scope=all`);
  const trigger = page.getByRole('button', {
    name: 'Ngưng tài khoản',
    exact: true,
  });
  await trigger.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText(target);
  await page.getByRole('checkbox', { name: /Tôi xác nhận/ }).check();
  await page.getByRole('button', { name: 'Hủy', exact: true }).click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Ở lại', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('checkbox', { name: /Tôi xác nhận/ }),
  ).toBeChecked();
  await page
    .getByLabel('Lý do', { exact: true })
    .fill('Synthetic lifecycle verification');
  await pauseWrite(page, `/api/v1/users/${target}/deactivate`);
  const confirm = page.getByRole('button', {
    name: 'Xác nhận ngưng tài khoản',
    exact: true,
  });
  await confirm.click();
  await expect(confirm).toHaveAttribute('aria-busy', 'true');
  await expect(
    page.getByRole('button', { name: 'Đóng hộp thoại' }),
  ).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  await releaseWrite(page);
  await expect(
    page.getByRole('button', { name: 'Tải lại dữ liệu' }),
  ).toHaveCount(0);
  await page.getByRole('button', { name: 'Hủy', exact: true }).click();
  await page.getByRole('button', { name: 'Bỏ thay đổi', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});
