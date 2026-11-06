import { expect, test, type Page } from './mock-test';

test.use({ trace: 'off', video: 'off', screenshot: 'off' });
const target = '00000000-0000-4000-8000-000000000002';
const url = `/app/users/${target}?scope=all`;

const signIn = async (page: Page, path = url, account = 'owner') => {
  await page.goto(path);
  await page.getByLabel('Email', { exact: true }).fill(`${account}@local`);
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
};

const profile = async (page: Page, name = 'Retained profile draft') => {
  await page
    .getByRole('button', { name: 'Chỉnh sửa hồ sơ', exact: true })
    .click();
  await page.getByLabel('Tên hiển thị', { exact: true }).fill(name);
  await page
    .getByLabel('Lý do chỉnh sửa', { exact: true })
    .fill('Synthetic workspace test');
};

const tab = async (page: Page, name: string) => {
  const trigger = page.getByRole('tab', { name, exact: true });
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-selected', 'true');
};

const owner = (page: Page) =>
  page.getByRole('checkbox', { name: 'Owner toàn hệ thống', exact: true });

const accessSave = (page: Page) =>
  page.getByRole('button', { name: 'Lưu thay đổi', exact: true });

const discard = (page: Page) =>
  page.getByRole('button', { name: 'Bỏ thay đổi', exact: true }).click();

const faults = async (
  page: Page,
  method: 'get' | 'post',
  path: string,
  status: number,
) => {
  await page.evaluate(
    async ({ method, path, status }) => {
      const browserModule = '/src/testing/mocks/browser.ts';
      const mswModule = '/node_modules/.vite/deps/msw.js';
      const { worker } = await import(/* @vite-ignore */ browserModule);
      const { http, HttpResponse } = await import(/* @vite-ignore */ mswModule);
      worker.use(
        http[method](`*${path}`, () =>
          HttpResponse.json(
            { status, code: status === 403 ? 'forbidden' : 'unexpected_error' },
            { status },
          ),
        ),
      );
    },
    { method, path, status },
  );
};

const clearFaults = (page: Page) =>
  page.evaluate(async () => {
    const browserModule = '/src/testing/mocks/browser.ts';
    const { worker } = await import(/* @vite-ignore */ browserModule);
    worker.resetHandlers();
  });

test('permission disclosures separate sources, preserve drafts and reveal server errors', async ({
  page,
}) => {
  await signIn(page, `${url}&tab=access`);
  const first = page.getByRole('group', { name: /^Khu trọ 1/ });
  const disclosure = first.locator('details').filter({
    has: page.locator('summary').filter({ hasText: /Quyền bổ sung/ }),
  });
  const trigger = first.locator('summary').filter({ hasText: /Quyền bổ sung/ });
  await expect(first).toHaveAccessibleName('Khu trọ 1');
  await expect(disclosure).not.toHaveAttribute('open');
  await expect(first).toContainText('Từ vai trò: 6 · Bổ sung: 0 · Hiệu lực: 6');
  const roleDisclosure = first.locator('details').filter({
    has: page.locator('summary').filter({ hasText: /Quyền từ vai trò/ }),
  });
  await expect(roleDisclosure).not.toHaveAttribute('open');
  await expect(first.locator('details')).toHaveCount(2);
  const roleTrigger = roleDisclosure.locator('summary');
  await roleTrigger.focus();
  await page.keyboard.press('Enter');
  await expect(roleDisclosure).toHaveAttribute('open');
  await expect(disclosure).not.toHaveAttribute('open');
  await page.keyboard.press('Space');
  await expect(roleDisclosure).not.toHaveAttribute('open');
  await expect(accessSave(page)).toBeDisabled();
  await trigger.focus();
  await page.keyboard.press('Enter');
  const grant = first.getByRole('checkbox', { name: /tenant\.manage/ });
  await grant.check();
  await trigger.click();
  await expect(disclosure).not.toHaveAttribute('open');
  await expect(first).toContainText('Bổ sung: 1 · Hiệu lực: 7');
  await expect(roleDisclosure).not.toHaveAttribute('open');
  const changes = page.getByRole('region', {
    name: 'Ảnh hưởng thay đổi phân quyền',
  });
  await expect(changes).toHaveCount(0);
  await expect(first.getByText('Xem mã quyền', { exact: true })).toHaveCount(0);
  await tab(page, 'Tài khoản');
  await tab(page, 'Phân quyền');
  await expect(disclosure).not.toHaveAttribute('open');
  await trigger.click();
  await expect(grant).toBeChecked();
  await trigger.click();
  await page.evaluate(async () => {
    const browserModule = '/src/testing/mocks/browser.ts';
    const mswModule = '/node_modules/.vite/deps/msw.js';
    const { worker } = await import(/* @vite-ignore */ browserModule);
    const { http, HttpResponse } = await import(/* @vite-ignore */ mswModule);
    worker.use(
      http.put(
        '*/api/v1/users/00000000-0000-4000-8000-000000000002/access',
        () =>
          HttpResponse.json(
            {
              errors: {
                'Assignments[0].ExtraCapabilities': [
                  'Synthetic grant rejected',
                ],
              },
            },
            { status: 400 },
          ),
      ),
    );
  });
  await accessSave(page).click();
  await page.getByRole('button', { name: 'Xác nhận', exact: true }).click();
  await expect(disclosure).toHaveAttribute('open');
  await expect(
    first.getByText('Synthetic grant rejected', { exact: true }),
  ).toBeVisible();
  await expect(grant).toBeChecked();
});

test('both drafts survive tab navigation; profile commit blocks dirty Access without inline recovery', async ({
  page,
}) => {
  const writes: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'PUT')
      writes.push(new URL(request.url()).pathname);
  });
  await signIn(page);
  await profile(page);
  await tab(page, 'Phân quyền');
  await owner(page).check();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expect(
    page.locator('[data-state="inactive"][role="tabpanel"]'),
  ).toHaveAttribute('inert', '');
  await page
    .getByRole('form', { name: 'Chỉnh sửa hồ sơ', includeHidden: true })
    .evaluate((form: HTMLFormElement) => form.requestSubmit());
  expect(writes).toEqual([]);
  await tab(page, 'Tài khoản');
  await page
    .getByRole('form', { name: 'Chỉnh sửa phân quyền', includeHidden: true })
    .evaluate((form: HTMLFormElement) => form.requestSubmit());
  expect(writes).toEqual([]);
  await expect(page.getByLabel('Tên hiển thị')).toHaveValue(
    'Retained profile draft',
  );
  await page
    .getByRole('button', { name: 'Lưu thông tin', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Chỉnh sửa hồ sơ', exact: true }),
  ).toBeVisible();
  await tab(page, 'Phân quyền');
  await expect(owner(page)).toBeChecked();
  await expect(accessSave(page)).toBeDisabled();
  await expect(
    page.getByRole('region', { name: 'Phân quyền cần tải lại' }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Tải lại phân quyền', exact: true }),
  ).toHaveCount(0);
  await expect(owner(page)).toBeChecked();
  expect(writes).toEqual([`/api/v1/users/${target}`]);
});

test('Access commit preserves and blocks a dirty profile; cancellation discards one editor only', async ({
  page,
}) => {
  await signIn(page);
  await profile(page);
  await tab(page, 'Phân quyền');
  await owner(page).check();
  await page.getByRole('button', { name: 'Hủy', exact: true }).click();
  await discard(page);
  await expect(owner(page)).not.toBeChecked();
  await tab(page, 'Tài khoản');
  await expect(page.getByLabel('Tên hiển thị')).toHaveValue(
    'Retained profile draft',
  );
  await tab(page, 'Phân quyền');
  await owner(page).check();
  await accessSave(page).click();
  await page.getByRole('button', { name: 'Xác nhận', exact: true }).click();
  await expect(accessSave(page)).toBeDisabled();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await tab(page, 'Tài khoản');
  await expect(page.getByLabel('Tên hiển thị')).toHaveValue(
    'Retained profile draft',
  );
  await expect(
    page.getByRole('button', { name: 'Lưu thông tin', exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Tải lại tài khoản', exact: true }),
  ).toHaveCount(0);
  await expect(page.getByLabel('Tên hiển thị')).toHaveValue(
    'Retained profile draft',
  );
});

test('pristine siblings adopt revisions and Access no-op/revert sends zero writes', async ({
  page,
}) => {
  const writes: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'PUT')
      writes.push(new URL(request.url()).pathname);
  });
  await signIn(page, `${url}&tab=access`);
  await expect(accessSave(page)).toBeDisabled();
  const assignment = page.getByRole('group', { name: /^Khu trọ 1/ });
  await assignment.getByText(/^Quyền bổ sung \(\d+\)$/).click();
  const grant = assignment.getByRole('checkbox', { name: /tenant\.manage/ });
  await grant.check();
  await grant.uncheck();
  await expect(accessSave(page)).toBeDisabled();
  await page
    .getByRole('form', { name: 'Chỉnh sửa phân quyền' })
    .evaluate((form: HTMLFormElement) => form.requestSubmit());
  expect(writes).toEqual([]);
  await owner(page).check();
  await accessSave(page).click();
  await page.getByRole('button', { name: 'Xác nhận', exact: true }).click();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await tab(page, 'Tài khoản');
  await profile(page, 'Profile after Access revision');
  await page
    .getByRole('button', { name: 'Lưu thông tin', exact: true })
    .click();
  await expect(
    page.getByRole('heading', {
      name: 'Profile after Access revision',
      exact: true,
    }),
  ).toBeVisible();
  await tab(page, 'Phân quyền');
  await expect(
    page.getByRole('region', { name: 'Phân quyền cần tải lại' }),
  ).toHaveCount(0);
  expect(writes).toEqual([
    `/api/v1/users/${target}/access`,
    `/api/v1/users/${target}`,
  ]);
});

test('tab browser history preserves drafts but leaving the entity still prompts', async ({
  page,
}) => {
  await signIn(page);
  await profile(page);
  await tab(page, 'Phân quyền');
  await page.goBack();
  await expect(page.getByLabel('Tên hiển thị')).toHaveValue(
    'Retained profile draft',
  );
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await page
    .getByRole('link', { name: 'Quay lại danh sách', exact: true })
    .click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.getByRole('button', { name: 'Ở lại', exact: true }).click();
  await expect(page.getByLabel('Tên hiển thị')).toHaveValue(
    'Retained profile draft',
  );
});

test('a committed profile with failed refresh stays successful and blocks further writes until recovery', async ({
  page,
}) => {
  await signIn(page);
  await profile(page, 'Committed before failed read');
  await faults(page, 'get', `/api/v1/users/${target}`, 500);
  await page
    .getByRole('button', { name: 'Lưu thông tin', exact: true })
    .click();
  await expect(
    page.locator('[data-notification-type="warning"]'),
  ).toContainText('Đã lưu thay đổi');
  await expect(
    page.getByRole('region', { name: 'Khôi phục tài khoản' }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('heading', {
      name: 'Committed before failed read',
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Chỉnh sửa hồ sơ', exact: true }),
  ).toBeDisabled();
  await clearFaults(page);
  await expect(
    page.getByRole('button', { name: 'Xác thực lại dữ liệu', exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole('link', { name: 'Quay lại danh sách', exact: true })
    .click();
  await page
    .getByRole('link', { name: 'Committed before failed read', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Chỉnh sửa hồ sơ', exact: true }),
  ).toBeEnabled();
});

test('authorization loss before submission performs no profile write', async ({
  page,
}) => {
  const writes: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'PUT') writes.push(request.url());
  });
  await signIn(page);
  await profile(page);
  await faults(page, 'get', '/api/v1/users/me', 403);
  await page
    .getByRole('button', { name: 'Lưu thông tin', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Lưu thông tin', exact: true }),
  ).toBeDisabled();
  expect(writes).toEqual([]);
  await expect(page.getByLabel('Tên hiển thị')).toHaveValue(
    'Retained profile draft',
  );
});

test('uncertain onboarding never retries automatically and requires credentials to be re-entered', async ({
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
  await page.getByLabel('Email đăng nhập').fill('uncertain@example.test');
  await page.getByLabel('Tên hiển thị').fill('Uncertain synthetic user');
  await page
    .getByLabel('Mật khẩu ban đầu', { exact: true })
    .fill('Synthetic-New-123!');
  await page
    .getByLabel('Xác nhận mật khẩu', { exact: true })
    .fill('Synthetic-New-123!');
  await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
  await page
    .getByRole('radio', { name: 'Owner toàn hệ thống', exact: true })
    .check();
  await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
  await page
    .getByLabel('Lý do tạo tài khoản')
    .fill('Synthetic unknown outcome');
  await faults(page, 'post', '/api/v1/users', 500);
  await page
    .getByRole('button', { name: 'Tạo tài khoản', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Tạo tài khoản', exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole('link', { name: 'Tìm tài khoản bằng email (tab mới)' }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Đã kiểm tra, chuẩn bị lần tạo mới' }),
  ).toHaveCount(0);
  expect(creates).toBe(1);
});

test('global Access return and legacy entry preserve their scopes; delegates cannot open global accounts', async ({
  page,
}) => {
  await signIn(
    page,
    `${url}&tab=access&${new URLSearchParams({ returnTo: '/app/access?scope=all&tab=users&q=Quản&page=1' })}`,
  );
  await expect(accessSave(page)).toBeDisabled();
  await page
    .getByRole('link', { name: 'Quay lại danh sách', exact: true })
    .click();
  await expect(page).toHaveURL(
    /\/app\/access\?scope=all&tab=users&q=Qu%E1%BA%A3n&page=1$/,
  );
  await page
    .getByRole('link', { name: /Quản lý khu trọ/ })
    .last()
    .click();
  await expect(
    page.getByRole('form', { name: 'Chỉnh sửa phân quyền' }),
  ).toBeVisible();
  await page.getByRole('button', { name: /Tài khoản:/ }).click();
  await page.getByRole('menuitem', { name: 'Đăng xuất', exact: true }).click();
  await signIn(page, url, 'delegate');
  await expect(
    page.getByRole('button', { name: 'Chỉnh sửa hồ sơ', exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('form', { name: 'Chỉnh sửa phân quyền' }),
  ).toHaveCount(0);
});

for (const width of [375, 1440]) {
  test(`workspace tabs and active footer reflow at ${width}px`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width, height: 900 });
    await signIn(page);
    const home = page.getByRole('link', { name: 'Trang chủ', exact: true });
    await expect(home).toHaveAttribute('href', '/app');
    await expect(home.locator('svg')).toHaveAttribute('aria-hidden', 'true');
    const back = page.getByRole('link', {
      name: 'Quay lại danh sách',
      exact: true,
    });
    await expect(back).toHaveText('Quay lại');
    await expect(back.locator('svg')).toHaveAttribute('aria-hidden', 'true');
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(
      page
        .getByRole('tabpanel', { name: 'Tài khoản' })
        .locator('input:visible'),
    ).toHaveCount(0);
    await profile(page);
    await tab(page, 'Phân quyền');
    await expect(page.locator('[data-form-actions]')).toHaveCount(1);
    await expect(page.locator('[data-form-actions="sticky"]')).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      )
      .toBe(true);
    await page.screenshot({
      path: info.outputPath(`workspace-access-${width}.png`),
      fullPage: true,
    });
    await tab(page, 'Tài khoản');
    await expect(page.locator('[data-form-actions]')).toHaveCount(1);
    await expect(page.locator('[data-form-actions="inline"]')).toBeVisible();
    await page.screenshot({
      path: info.outputPath(`workspace-account-${width}.png`),
      fullPage: true,
    });
  });
}

test('pending Access preflight blocks sibling profile writes while tabs preserve drafts', async ({
  page,
}) => {
  const profileWrites: string[] = [];
  page.on('request', (request) => {
    if (
      request.method() === 'PUT' &&
      new URL(request.url()).pathname === `/api/v1/users/${target}`
    )
      profileWrites.push(request.url());
  });
  await signIn(page);
  await profile(page);
  await tab(page, 'Phân quyền');
  await page
    .getByRole('group', { name: /^Khu trọ 1/ })
    .getByText(/^Quyền bổ sung \(\d+\)$/)
    .click();
  await page
    .getByRole('group', { name: /^Khu trọ 1/ })
    .getByRole('checkbox', { name: /tenant\.manage/ })
    .check();
  await page.evaluate(async () => {
    const browserModule = '/src/testing/mocks/browser.ts';
    const mswModule = '/node_modules/.vite/deps/msw.js';
    const fixturesModule = '/src/testing/mocks/access-fixtures.ts';
    const { worker } = await import(/* @vite-ignore */ browserModule);
    const { http, HttpResponse } = await import(/* @vite-ignore */ mswModule);
    const { mockRoles } = await import(/* @vite-ignore */ fixturesModule);
    const gate = new Promise<void>((resolve) => {
      Object.assign(window, { releaseWorkspacePreflight: resolve });
    });
    worker.use(
      http.get(
        '*/api/v1/properties/10000000-0000-4000-8000-000000000001/roles',
        async () => {
          await gate;

          return HttpResponse.json(
            mockRoles.filter(
              (role: { isProtected: boolean; propertyId: string | null }) =>
                !role.isProtected &&
                (role.propertyId === null ||
                  role.propertyId === '10000000-0000-4000-8000-000000000001'),
            ),
          );
        },
        { once: true },
      ),
    );
  });
  await accessSave(page).click();
  await page.getByRole('button', { name: 'Xác nhận', exact: true }).click();
  await expect(
    page.getByRole('button', {
      name: 'Lưu thay đổi',
      exact: true,
      includeHidden: true,
    }),
  ).toBeDisabled();
  const dialog = page.getByRole('alertdialog');
  await expect(
    dialog.getByRole('button', { name: 'Hủy', exact: true }),
  ).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  await page
    .getByRole('form', { name: 'Chỉnh sửa hồ sơ', includeHidden: true })
    .evaluate((form: HTMLFormElement) => form.requestSubmit());
  expect(profileWrites).toHaveLength(0);
  await page.evaluate(() =>
    (
      window as unknown as { releaseWorkspacePreflight: () => void }
    ).releaseWorkspacePreflight(),
  );
  await expect(dialog).toHaveCount(0);
  await tab(page, 'Tài khoản');
  await expect(
    page.getByRole('region', { name: 'Khôi phục tài khoản' }),
  ).toHaveCount(0);
  await expect(page.getByLabel('Tên hiển thị')).toHaveValue(
    'Retained profile draft',
  );
});

test('security dialog retained through tab history blocks an obsolete account revision', async ({
  page,
}) => {
  const writes: string[] = [];
  page.on('request', (request) => {
    if (
      (request.method() === 'PUT' || request.method() === 'POST') &&
      new URL(request.url()).pathname.startsWith(`/api/v1/users/${target}/`)
    )
      writes.push(new URL(request.url()).pathname);
  });
  await signIn(page);
  writes.length = 0;
  await tab(page, 'Phân quyền');
  await tab(page, 'Tài khoản');
  await page
    .getByRole('button', { name: 'Ngưng tài khoản', exact: true })
    .click();
  await page
    .getByLabel('Lý do', { exact: true })
    .fill('Retained security reason');
  await page.getByRole('checkbox', { name: /Tôi xác nhận/ }).check();
  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page
    .getByRole('group', { name: /^Khu trọ 1/ })
    .getByText(/^Quyền bổ sung \(\d+\)$/)
    .click();
  await page
    .getByRole('group', { name: /^Khu trọ 1/ })
    .getByRole('checkbox', { name: /tenant\.manage/ })
    .check();
  await accessSave(page).click();
  await page.getByRole('button', { name: 'Xác nhận', exact: true }).click();
  await expect(
    page.getByText('Không có thay đổi', { exact: true }),
  ).toBeVisible();
  await page.goForward();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByLabel('Lý do', { exact: true })).toHaveValue(
    'Retained security reason',
  );
  await expect(page.getByRole('dialog').getByRole('alert')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Xác nhận ngưng tài khoản', exact: true }),
  ).toBeDisabled();
  expect(writes).toEqual([`/api/v1/users/${target}/access`]);
});

test('list separates no matches, out-of-range pages and invalid pages with recovery', async ({
  page,
}) => {
  await signIn(page, '/app/users?scope=all&page=999');
  await expect(
    page.getByRole('heading', { name: 'Trang không có dữ liệu' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Về trang đầu' }).click();
  await expect(
    page.getByRole('table', { name: 'Danh sách tài khoản' }),
  ).toBeVisible();
  await page.getByLabel('Tìm tài khoản').fill('no-such-synthetic-account');
  await expect(
    page.getByRole('heading', { name: 'Không tìm thấy tài khoản' }),
  ).toBeVisible();
  await page.goto('/app/users?scope=all&page=invalid');
  await page.getByLabel('Email', { exact: true }).fill('owner@local');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Trang không hợp lệ' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Về trang đầu' }).click();
  await expect(
    page.getByRole('table', { name: 'Danh sách tài khoản' }),
  ).toBeVisible();
});

for (const width of [1440, 375]) {
  test(`property removal is draft-only and Save confirms once at ${width}px`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width, height: 900 });
    const writes: string[] = [];
    page.on('request', (request) => {
      if (request.method() === 'PUT') writes.push(request.url());
    });
    await signIn(page, `${url}&tab=access`);
    const first = page.getByRole('group', { name: 'Khu trọ 1', exact: true });
    await expect(first).toHaveAccessibleName('Khu trọ 1');
    await first.getByText(/^Quyền bổ sung \(\d+\)$/).click();
    await first.getByText(/^Quyền từ vai trò \(\d+\)$/).click();
    const inherited = first.getByRole('region', { name: 'Quyền từ vai trò' });
    await expect(inherited.getByRole('listitem')).toHaveCount(6);
    await expect(inherited.getByRole('checkbox')).toHaveCount(0);
    const extras = first.getByRole('group', {
      name: 'Quyền bổ sung',
      exact: true,
    });
    await expect(
      extras.getByRole('checkbox', { name: /property\.read/ }),
    ).toHaveCount(0);
    await expect(
      extras.getByRole('checkbox', { name: /tenant\.manage/ }),
    ).toBeEnabled();
    await expect(first.locator('details')).toHaveCount(2);
    await expect(extras.locator('legend').first()).toHaveCSS(
      'font-size',
      '14px',
    );
    await expect(extras.locator('label').first()).toHaveCSS(
      'font-size',
      '14px',
    );
    await page.screenshot({
      path: info.outputPath(`permission-sections-${width}.png`),
      fullPage: true,
    });
    await page
      .getByRole('button', { name: 'Gỡ khu trọ 2', exact: true })
      .click();
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    await expect(
      page.getByRole('group', { name: 'Khu trọ 2', exact: true }),
    ).toHaveCount(0);
    expect(writes).toHaveLength(0);
    await accessSave(page).click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toHaveCount(1);
    await expect(
      dialog.getByRole('button', { name: 'Hủy', exact: true }),
    ).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(accessSave(page)).toBeFocused();
    expect(writes).toHaveLength(0);
    await accessSave(page).click();
    await dialog.getByRole('button', { name: 'Xác nhận', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(accessSave(page)).toBeDisabled();
    expect(writes).toHaveLength(1);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
}
