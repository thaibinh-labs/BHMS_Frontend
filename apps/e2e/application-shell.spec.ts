import { expect, smokeAt, test, type Page } from './mock-test';

const allowedSessionRequests = [
  'POST /api/v1/users/login',
  'POST /api/v1/users/refresh',
  'POST /api/v1/users/logout',
  'GET /api/v1/users/me',
  'GET /api/v1/properties',
];

const apiRequestsByPage = new WeakMap<Page, Set<string>>();

test.beforeEach(({ page }) => {
  const requests = new Set<string>();
  apiRequestsByPage.set(page, requests);
  page.on('request', (request) => {
    const pathname = new URL(request.url()).pathname;
    if (pathname.startsWith('/api/'))
      requests.add(`${request.method()} ${pathname}`);
  });
});

test.afterEach(({ page }) => {
  const requests = [...(apiRequestsByPage.get(page) ?? [])];
  expect(requests).toContain('POST /api/v1/users/login');
  for (const request of requests)
    expect(
      allowedSessionRequests.includes(request) ||
        /^GET \/api\/v1\/properties\/[a-f\d-]+(?:\/access)?$/.test(request) ||
        // The dashboard loads its reports once signed in.
        /^POST \/api\/v1\/reports\//.test(request),
    ).toBe(true);
});

const signIn = async (page: Page, account = 'owner') => {
  await page.getByLabel('Email', { exact: true }).fill(`${account}@local`);
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
};

// Wide layouts collapse the sidebar in place; narrow ones open it as a drawer.
const checkNavigationControls = async (page: Page, width: number) => {
  if (width >= 1024) {
    await page
      .getByRole('button', { name: 'Thu gọn thanh điều hướng' })
      .click();
    await expect(
      page.getByRole('button', { name: 'Mở rộng thanh điều hướng' }),
    ).toBeVisible();
    await expect(
      page.getByLabel('Điều hướng ứng dụng', { exact: true }),
    ).toHaveCSS('width', '72px');
    await page
      .getByRole('button', { name: 'Mở rộng thanh điều hướng' })
      .click();
    await expect(
      page.getByLabel('Điều hướng ứng dụng', { exact: true }),
    ).toHaveCSS('width', '240px');
  } else {
    await page.getByRole('button', { name: 'Mở điều hướng' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: 'Mở điều hướng' }),
    ).toBeFocused();
  }
};

test.describe('Mock access and application shell', () => {
  test(
    'redirects an anonymous visitor through login and into the requested module',
    { tag: '@smoke' },
    async ({ page }) => {
      await page.goto('/app/properties');

      await expect(
        page.getByRole('heading', { name: 'Đăng nhập', exact: true }),
      ).toBeVisible();
      await expect(
        page
          .getByText('Dữ liệu mô phỏng - chỉ dùng để xem giao diện.', {
            exact: true,
          })
          .first(),
      ).toBeVisible();
      await expect(page.getByRole('banner')).toHaveCount(0);
      await signIn(page);

      await expect(page).toHaveURL(/\/app\/properties(?:\?|$)/);
      await expect(
        page.getByRole('img', { name: 'BHMS' }).first(),
      ).toBeVisible();
      await expect(
        page.getByRole('navigation', { name: 'Điều hướng chính' }),
      ).toBeVisible();
      await expect(
        page
          .getByRole('navigation', { name: 'Đường dẫn trang' })
          .locator('[aria-current="page"]'),
      ).toHaveText('Khu trọ và phòng');
      await expect(
        page.getByRole('table', { name: 'Danh sách khu trọ' }),
      ).toBeVisible();
    },
  );

  test(
    'signs out to login and remains anonymous after a refresh',
    { tag: '@smoke' },
    async ({ page }) => {
      await page.goto('/app');
      await signIn(page);

      await page
        .getByRole('button', { name: 'Tài khoản: Chủ hệ thống' })
        .click();
      await expect(
        page.getByRole('menu').getByText('Chủ hệ thống', { exact: true }),
      ).toBeVisible();
      await page.getByRole('menuitem', { name: 'Đăng xuất' }).click();

      await expect(page).toHaveURL(/\/login(?:\?|$)/);
      expect([...(apiRequestsByPage.get(page) ?? [])]).toEqual(
        expect.arrayContaining([
          'POST /api/v1/users/login',
          'GET /api/v1/users/me',
          'POST /api/v1/users/logout',
        ]),
      );
      await page.reload();
      await expect(
        page.getByRole('heading', { name: 'Đăng nhập', exact: true }),
      ).toBeVisible();
    },
  );

  for (const [account, displayName] of [
    ['manager', 'Quản lý khu trọ'],
    ['cashier', 'Thu ngân'],
  ]) {
    test(`${account} can view the dashboard without global grants`, async ({
      page,
    }) => {
      await page.goto('/app');
      await signIn(page, account);
      await expect(page).toHaveURL(/\/app(?:\?|$)/);
      await expect(
        page.getByRole('heading', { name: 'Tổng quan và báo cáo' }),
      ).toBeAttached();
      await expect(page.getByText('Không có quyền truy cập')).toHaveCount(0);
      await expect(
        page.getByRole('link', { name: 'Tổng quan và báo cáo' }),
      ).toBeVisible();
      // Audit can be granted per Property, so only the global-only links are absent.
      await expect(
        page.getByRole('link', { name: /Người dùng|Phân quyền/ }),
      ).toHaveCount(0);
      await page
        .getByRole('button', { name: `Tài khoản: ${displayName}` })
        .click();
      await expect(
        page.getByRole('menu').getByText(displayName, { exact: true }),
      ).toBeVisible();
      await page.keyboard.press('Escape');

      // Reloading resets the memory-only MSW session; authenticate the direct route again.
      await page.goto('/app/users?scope=all');
      await signIn(page, account);
      await expect(page.getByText('Không có quyền truy cập')).toBeVisible();
    });
  }

  test('opens the responsive mobile navigation sheet after mock sign-in', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/app');
    await signIn(page, 'cashier');

    await page.getByRole('button', { name: 'Mở điều hướng' }).click();
    await expect(
      page.getByRole('navigation', { name: 'Điều hướng chính' }),
    ).toBeVisible();
    await expect(
      page.getByRole('dialog').getByRole('heading', { name: 'Vận hành' }),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Hóa đơn, thanh toán và công nợ' }),
    ).toBeVisible();
    await expect(
      page.getByRole('dialog').getByRole('link', { name: /Người dùng/ }),
    ).toHaveCount(0);
  });

  for (const width of [1440, 1024, 768, 375]) {
    test(
      `keeps login and the shell usable at ${width}px`,
      { tag: smokeAt(width, 375) },
      async ({ page }, testInfo) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto('/app/properties');
        await expect(page.getByLabel('Email', { exact: true })).toBeVisible();
        await expect(
          page.getByRole('button', { name: 'Đăng nhập' }),
        ).toBeInViewport();
        await expect(page.getByRole('button', { name: 'Đăng nhập' })).toHaveCSS(
          'background-color',
          'rgb(2, 62, 138)',
        );
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        ).toBe(true);
        await page.screenshot({
          path: testInfo.outputPath(`login-${width}.png`),
          fullPage: true,
        });

        await signIn(page);
        await expect(
          page
            .getByRole('navigation', { name: 'Đường dẫn trang' })
            .locator('[aria-current="page"]'),
        ).toHaveText('Khu trọ và phòng');
        await expect(
          page.getByRole('button', { name: 'Tài khoản: Chủ hệ thống' }),
        ).toHaveCSS('height', width < 768 ? '44px' : '40px');
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        ).toBe(true);

        await checkNavigationControls(page, width);

        await page.screenshot({
          path: testInfo.outputPath(`shell-${width}.png`),
          fullPage: true,
        });
      },
    );
  }

  test('ignores a legacy dark preference across reloads', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('bhms.ui.theme.v1', 'dark');
      document.documentElement.classList.add('dark');
    });
    await page.goto('/app/properties');
    await signIn(page);
    await expect(page.getByRole('button', { name: 'Dark theme' })).toHaveCount(
      0,
    );
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await expect(page.locator('.app-frame')).toHaveCount(0);
    await expect(page.getByLabel('Điều hướng ứng dụng')).toHaveCSS(
      'background-color',
      'rgb(3, 4, 94)',
    );
    await expect(page.getByLabel('Điều hướng ứng dụng')).toHaveCSS(
      'background-image',
      'none',
    );
    await expect(page.locator('body')).toHaveCSS(
      'background-color',
      'rgb(255, 255, 255)',
    );
    await expect(page.getByRole('banner')).toHaveCSS(
      'background-color',
      'rgb(255, 255, 255)',
    );
    await page.reload();
    await expect(
      page.getByRole('heading', { name: 'Đăng nhập', exact: true }),
    ).toBeVisible();
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await expect(page.locator('.app-frame')).toHaveCount(0);
    await expect(page.locator('body')).toHaveCSS(
      'background-color',
      'rgb(255, 255, 255)',
    );
  });
});
