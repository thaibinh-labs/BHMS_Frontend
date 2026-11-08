import { expect, test, type Page } from './mock-test';

const propertyId = '10000000-0000-4000-8000-000000000001';
const memberId = '00000000-0000-4000-8000-000000000002';
const roleId = '20000000-0000-4000-8000-000000000004';

const signIn = async (page: Page, path: string, account = 'owner') => {
  await page.goto(path);
  await page.getByLabel('Email', { exact: true }).fill(`${account}@local`);
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
};

const faults = async (page: Page, method: 'get' | 'post', path: string) => {
  await page.evaluate(
    async ({ method, path }) => {
      const browserModule = '/src/testing/mocks/browser.ts';
      const mswModule = '/node_modules/.vite/deps/msw.js';
      const { worker } = await import(/* @vite-ignore */ browserModule);
      const { http, HttpResponse } = await import(/* @vite-ignore */ mswModule);
      worker.use(
        http[method](`*${path}`, () =>
          HttpResponse.json(
            { status: 500, code: 'unexpected_error' },
            { status: 500 },
          ),
        ),
      );
    },
    { method, path },
  );
};

const clearFaults = (page: Page) =>
  page.evaluate(async () => {
    const browserModule = '/src/testing/mocks/browser.ts';
    const { worker } = await import(/* @vite-ignore */ browserModule);
    worker.resetHandlers();
  });

const saveButton = (page: Page) =>
  page.getByRole('button', { name: 'Lưu thay đổi', exact: true });

const grant = (page: Page) =>
  page.getByRole('checkbox', { name: /tenant\.manage/ });

const submitWithoutButton = (page: Page) =>
  page
    .locator('form[aria-label]')
    .last()
    .evaluate((form) => (form as HTMLFormElement).requestSubmit());

const expectNoRoleCreation = (page: Page) =>
  expect(
    page.getByRole('link', { name: 'Tạo vai trò', exact: true }),
  ).toHaveCount(0);

const openAndLeaveRoleCreation = async (page: Page) => {
  const create = page.getByRole('link', { name: 'Tạo vai trò', exact: true });
  await expect(create).toBeVisible();
  await expect(create).toHaveText('Tạo');
  await create.click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Tạo vai trò' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Quay lại danh sách' }).click();
  await expect(page).toHaveURL(/tab=roles/);
  await expect(page).toHaveURL(/q=manager/);
};

// Global roles are fixed; only a Property scope offers role creation.
const scopes = [
  {
    scope: 'global',
    context: 'scope=all',
    detail: 'users',
    roleCreation: expectNoRoleCreation,
  },
  {
    scope: 'property',
    context: `propertyId=${propertyId}`,
    detail: 'members',
    roleCreation: openAndLeaveRoleCreation,
  },
];

for (const { scope, context, detail: detailPath, roleCreation } of scopes) {
  test(`${scope} Access list retains query state and contextual creation`, async ({
    page,
  }) => {
    await signIn(page, `/app/access?${context}&q=manager&page=1`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(
      page.getByRole('navigation', { name: 'Đường dẫn trang' }),
    ).toHaveCount(1);
    await expect(
      page.getByRole('link', { name: 'Tạo vai trò', exact: true }),
    ).toHaveCount(0);
    const detail = page.getByRole('link', {
      name: 'Quản lý khu trọ',
      exact: true,
    });
    await expect(detail).toHaveAttribute(
      'href',
      new RegExp(`/app/access/${detailPath}/${memberId}`),
    );
    await detail.click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.locator('[data-form-actions="sticky"]')).toHaveCount(1);
    await page.getByRole('link', { name: 'Quay lại danh sách' }).click();
    await expect(page).toHaveURL(
      new RegExp(`\\/app\\/access\\?${context}&q=manager&page=1$`),
    );
    await page.getByRole('tab', { name: 'Vai trò', exact: true }).click();
    await roleCreation(page);
  });
}

const openExtraGrants = (page: Page) =>
  page.getByText(/^Quyền bổ sung \(\d+\)$/).click();

// Member editors fold extra grants away; role editors show them directly.
const kinds = [
  {
    kind: 'role',
    target: `roles/${roleId}`,
    showGrants: async () => {},
    refreshPath: `/api/v1/properties/${propertyId}/roles`,
  },
  {
    kind: 'member',
    target: `members/${memberId}`,
    showGrants: openExtraGrants,
    refreshPath: `/api/v1/properties/${propertyId}/users/${memberId}/access`,
  },
];

for (const { kind, target, showGrants, refreshPath } of kinds) {
  test(`${kind} no-op submit and cancel preserve the revision without writes`, async ({
    page,
  }) => {
    let writes = 0;
    page.on('request', (request) => {
      if (request.method() === 'PUT') writes++;
    });
    await signIn(
      page,
      `/app/access/${target}?propertyId=${propertyId}`,
      'delegate',
    );
    await showGrants(page);
    await expect(grant(page)).toBeEnabled();
    await expect(saveButton(page)).toBeDisabled();
    await expect(saveButton(page)).toBeDisabled();
    await submitWithoutButton(page);
    await grant(page).check();
    await expect(saveButton(page)).toBeEnabled();
    await grant(page).uncheck();
    await expect(saveButton(page)).toBeDisabled();
    await submitWithoutButton(page);
    await grant(page).check();
    await page
      .locator('[data-form-actions]')
      .getByRole('button', { name: 'Hủy', exact: true })
      .click();
    await page.getByRole('button', { name: 'Ở lại', exact: true }).click();
    await expect(grant(page)).toBeChecked();
    await page
      .locator('[data-form-actions]')
      .getByRole('button', { name: 'Hủy', exact: true })
      .click();
    await page
      .getByRole('button', { name: 'Bỏ thay đổi', exact: true })
      .click();
    await expect(grant(page)).not.toBeChecked();
    await expect(saveButton(page)).toBeDisabled();
    expect(writes).toBe(0);
  });

  test(`${kind} committed update survives a failed refresh without replay`, async ({
    page,
  }) => {
    let writes = 0;
    page.on('request', (request) => {
      if (request.method() === 'PUT') writes++;
    });
    await signIn(
      page,
      `/app/access/${target}?propertyId=${propertyId}`,
      'delegate',
    );
    await showGrants(page);
    await expect(grant(page)).toBeEnabled();
    await grant(page).check();
    await faults(page, 'get', refreshPath);
    await saveButton(page).click();
    await expect(
      page.getByRole('region', { name: 'Khôi phục dữ liệu' }),
    ).toHaveCount(0);
    await expect(
      page.locator('[data-notification-type="warning"]'),
    ).toHaveCount(1);
    await expect(saveButton(page)).toBeDisabled();
    await submitWithoutButton(page);
    expect(writes).toBe(1);
    await clearFaults(page);
    await expect(
      page.getByRole('button', { name: 'Tải lại dữ liệu', exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole('region', { name: 'Khôi phục dữ liệu' }),
    ).toHaveCount(0);
    await expect(grant(page)).toBeChecked();
    await expect(saveButton(page)).toBeDisabled();
    expect(writes).toBe(1);
  });
}

test('committed role creation blocks replay without inline recovery', async ({
  page,
}) => {
  let creates = 0;
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().endsWith('/roles'))
      creates++;
  });
  await signIn(page, `/app/access/roles/new?propertyId=${propertyId}`);
  const create = page.getByRole('button', { name: 'Tạo vai trò', exact: true });
  await expect(create).toBeEnabled();
  await page
    .getByLabel('Tên vai trò', { exact: true })
    .fill('Vai trò chờ xác thực');
  await faults(page, 'get', '/api/v1/access/capabilities');
  await create.click();
  await expect(
    page.getByRole('region', { name: 'Khôi phục dữ liệu' }),
  ).toHaveCount(0);
  await expect(page).toHaveURL(/\/roles\/new\?/);
  await expect(create).toBeDisabled();
  await submitWithoutButton(page);
  expect(creates).toBe(1);
  await clearFaults(page);
  await expect(
    page.getByRole('button', { name: 'Tải lại dữ liệu', exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Mở vai trò đã tạo', exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole('link', { name: 'Quay lại danh sách', exact: true })
    .click();
  await page.getByRole('tab', { name: 'Vai trò', exact: true }).click();
  await page
    .getByRole('link', {
      name: 'Xem vai trò Vai trò chờ xác thực',
      exact: true,
    })
    .click();
  await expect(page).not.toHaveURL(/\/roles\/new\?/);
  await expect(page.getByLabel('Tên vai trò', { exact: true })).toHaveValue(
    'Vai trò chờ xác thực',
  );
  await expect(saveButton(page)).toBeDisabled();
  expect(creates).toBe(1);
});

test('uncertain role creation keeps its draft and requires checking the list', async ({
  page,
}) => {
  let creates = 0;
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().endsWith('/roles'))
      creates++;
  });
  await signIn(
    page,
    `/app/access/roles/new?propertyId=${propertyId}`,
    'delegate',
  );
  const create = page.getByRole('button', { name: 'Tạo vai trò', exact: true });
  await expect(create).toBeEnabled();
  await page
    .getByLabel('Tên vai trò', { exact: true })
    .fill('Bản nháp chưa xác định');
  await faults(page, 'post', `/api/v1/properties/${propertyId}/roles`);
  await create.click();
  await expect(
    page.getByRole('region', { name: 'Kiểm tra kết quả tạo vai trò' }),
  ).toHaveCount(0);
  await expect(page.getByLabel('Tên vai trò', { exact: true })).toHaveValue(
    'Bản nháp chưa xác định',
  );
  await expect(create).toBeDisabled();
  await submitWithoutButton(page);
  expect(creates).toBe(1);
  await page.getByRole('link', { name: 'Quay lại danh sách' }).click();
  await page.getByRole('button', { name: 'Bỏ thay đổi', exact: true }).click();
  await expect(page).toHaveURL(
    new RegExp(`/app/access\\?propertyId=${propertyId}$`),
  );
});

test('unchanged membership removal is a separate scoped command', async ({
  page,
}) => {
  await signIn(
    page,
    `/app/access/members/${memberId}?propertyId=${propertyId}`,
    'delegate',
  );
  await page.getByText(/^Quyền bổ sung \(\d+\)$/).click();
  await expect(grant(page)).toBeEnabled();
  await expect(saveButton(page)).toBeDisabled();
  await page
    .getByRole('button', { name: 'Gỡ thành viên khỏi khu trọ', exact: true })
    .click();
  await expect(
    page.getByRole('alertdialog', {
      name: 'Gỡ thành viên khỏi Khu trọ An Bình?',
    }),
  ).toBeVisible();
  const request = page.waitForRequest(
    (request) =>
      request.method() === 'PUT' &&
      request.url().endsWith(`/users/${memberId}/access`),
  );
  await page.getByRole('button', { name: 'Xác nhận', exact: true }).click();
  expect((await request).postDataJSON()).toMatchObject({
    roleId: null,
    extraCapabilities: [],
  });
  await expect(
    page.getByText('Đã lưu thay đổi.', { exact: true }),
  ).toBeVisible();
  await expect(page).toHaveURL(
    new RegExp(`/app/access\\?propertyId=${propertyId}$`),
  );
  await expect(
    page.getByRole('table', { name: 'Danh sách thành viên', exact: true }),
  ).toBeVisible();
  await expect(
    page.locator(`a[href^="/app/access/members/${memberId}"]`),
  ).toHaveCount(0);
  await expect(page.locator('[data-form-actions]')).toHaveCount(0);
});

for (const context of ['scope=all', `propertyId=${propertyId}`]) {
  test(`Access list has actionable empty and invalid page states in ${context}`, async ({
    page,
  }) => {
    await signIn(page, `/app/access?${context}&page=999`);
    await expect(
      page.getByRole('heading', {
        name: 'Trang không có dữ liệu',
        exact: true,
      }),
    ).toBeVisible();
    await page
      .getByRole('button', { name: 'Về trang đầu', exact: true })
      .click();
    await expect(page.getByRole('table')).toBeVisible();
    await page
      .getByLabel('Tìm tài khoản', { exact: true })
      .fill('no-such-synthetic-account');
    await expect(
      page.getByRole('heading', {
        name: 'Không tìm thấy tài khoản',
        exact: true,
      }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Xóa bộ lọc', exact: true }).click();
    await expect(page.getByRole('table')).toBeVisible();
    await signIn(page, `/app/access?${context}&page=invalid`);
    await expect(
      page.getByRole('heading', { name: 'Trang không hợp lệ', exact: true }),
    ).toBeVisible();
    await page
      .getByRole('button', { name: 'Về trang đầu', exact: true })
      .click();
    await expect(page.getByRole('table')).toBeVisible();
  });
}

for (const width of [320, 1280]) {
  test(`Member editor keeps scope, permission focus and footer usable at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await signIn(
      page,
      `/app/access/members/${memberId}?propertyId=${propertyId}`,
      'delegate',
    );
    await page.getByText(/^Quyền bổ sung \(\d+\)$/).click();
    await expect(grant(page)).toBeEnabled();
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(
      page.getByLabel('Phạm vi hiện tại', { exact: true }),
    ).toContainText('An Bình');
    const scope = page.getByRole('combobox', { name: /Phạm vi khu trọ:/ });
    const label = scope.locator(':scope > span');
    expect(
      await label.evaluate((element) => element.getBoundingClientRect().height),
    ).toBeLessThanOrEqual(44);
    await page
      .getByRole('combobox', { name: 'Vai trò khu trọ', exact: true })
      .focus();
    const closedGroups = page.locator('details:not([open]) > summary');
    while (await closedGroups.count()) await closedGroups.first().click();
    const last = page.getByRole('checkbox', {
      name: /report\.financial\.read/,
    });
    await last.focus();
    const footer = page.locator('[data-form-actions="sticky"]');
    await expect(footer).toHaveCount(1);
    await expect
      .poll(async () => {
        const input = (await last.boundingBox())!;
        const bar = (await footer.boundingBox())!;

        return input.y >= 64 && input.y + input.height <= bar.y;
      })
      .toBe(true);
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      )
      .toBe(true);
    await page.screenshot({ path: `test-results/member-footer-${width}.png` });
  });
}

test('role deactivation confirms membership and grant removal; reactivation does not restore them', async ({
  page,
}) => {
  await signIn(page, `/app/access/roles/${roleId}?propertyId=${propertyId}`);
  const active = page.getByRole('switch', { name: 'Vai trò hoạt động' });
  await expect(active).toBeEnabled();
  const prepared = await page.evaluate(
    async ({ memberId, propertyId, roleId }) => {
      const tokens = JSON.parse(sessionStorage.getItem('bhms.auth.tokens.v1')!);
      const headers = {
        Authorization: `Bearer ${tokens.accessToken}`,
        'Content-Type': 'application/json',
      };
      const path = `/api/v1/users/${memberId}/access`;
      const current = await (await fetch(path, { headers })).json();
      const result = await fetch(path, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          ...current,
          assignments: current.assignments.map(
            (assignment: {
              propertyId: string;
              roleId: string;
              extraCapabilities: string[];
            }) =>
              assignment.propertyId === propertyId
                ? {
                    ...assignment,
                    roleId,
                    extraCapabilities: ['tenant.manage'],
                  }
                : assignment,
          ),
        }),
      });

      return result.status;
    },
    { memberId, propertyId, roleId },
  );
  expect(prepared).toBe(200);

  const readAssignments = () =>
    page.evaluate(async (memberId) => {
      const tokens = JSON.parse(sessionStorage.getItem('bhms.auth.tokens.v1')!);
      const response = await fetch(`/api/v1/users/${memberId}/access`, {
        headers: { Authorization: `Bearer ${tokens.accessToken}` },
      });

      return (await response.json()).assignments as {
        propertyId: string;
        extraCapabilities: string[];
      }[];
    }, memberId);

  await active.click();
  await saveButton(page).click();
  const confirmation = page.getByRole('alertdialog', {
    name: 'Ngưng hoạt động vai trò Tra cứu khu trọ?',
  });
  await expect(confirmation).toContainText('toàn bộ quyền bổ sung');
  await expect(confirmation).toContainText('không khôi phục');
  await confirmation
    .getByRole('button', { name: 'Xác nhận', exact: true })
    .click();
  await expect(active).toHaveAttribute('aria-checked', 'false');
  await expect(saveButton(page)).toHaveAccessibleDescription(
    'Không có thay đổi',
  );
  const remaining = await readAssignments();
  expect(remaining).toHaveLength(1);
  expect(remaining[0].propertyId).not.toBe(propertyId);
  await active.click();
  await saveButton(page).click();
  await expect(active).toHaveAttribute('aria-checked', 'true');
  await expect(saveButton(page)).toHaveAccessibleDescription(
    'Không có thay đổi',
  );
  expect(await readAssignments()).toEqual(remaining);
});

test('removed membership blocks replay after failed revalidation without inline recovery', async ({
  page,
}) => {
  await signIn(
    page,
    `/app/access/members/${memberId}?propertyId=${propertyId}`,
    'delegate',
  );
  await page.getByText(/^Quyền bổ sung \(\d+\)$/).click();
  await expect(grant(page)).toBeEnabled();
  let reads = 0;
  let writes = 0;
  page.on('request', (request) => {
    if (request.url().endsWith(`/users/${memberId}/access`)) {
      if (request.method() === 'GET') reads++;
      if (request.method() === 'PUT') writes++;
    }
  });
  await faults(page, 'get', `/api/v1/properties/${propertyId}/roles`);
  await page
    .getByRole('button', { name: 'Gỡ thành viên khỏi khu trọ', exact: true })
    .click();
  await page.getByRole('button', { name: 'Xác nhận', exact: true }).click();
  await expect(
    page.getByRole('region', { name: 'Khôi phục dữ liệu' }),
  ).toHaveCount(0);
  await expect(
    page.getByText(
      'Đã gỡ thành viên khỏi khu trọ. Quay lại danh sách để tiếp tục.',
      { exact: true },
    ),
  ).toBeVisible();
  await expect(saveButton(page)).toBeDisabled();
  await submitWithoutButton(page);
  expect({ reads, writes }).toEqual({ reads: 0, writes: 1 });
  await clearFaults(page);
  await expect(
    page.getByRole('button', { name: 'Tải lại dữ liệu', exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('region', { name: 'Khôi phục dữ liệu' }),
  ).toHaveCount(0);
  await page
    .getByRole('link', { name: 'Quay lại danh sách', exact: true })
    .click();
  await expect(
    page.getByRole('table', { name: 'Danh sách thành viên', exact: true }),
  ).toBeVisible();
  expect({ reads, writes }).toEqual({ reads: 0, writes: 1 });
});
