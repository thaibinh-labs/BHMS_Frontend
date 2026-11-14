import { expect, test, type Page } from '@playwright/test';

// Read-only journeys. Provisioning and controlled authority changes belong to the dataset maintainer.
const required = [
  'BHMS_E2E_DATASET',
  'BHMS_E2E_OWNER_EMAIL',
  'BHMS_E2E_OWNER_PASSWORD',
  'BHMS_E2E_DELEGATE_EMAIL',
  'BHMS_E2E_DELEGATE_PASSWORD',
  'BHMS_E2E_AUDIT_ONLY_EMAIL',
  'BHMS_E2E_AUDIT_ONLY_PASSWORD',
  'BHMS_E2E_AUDIT_DENIED_EMAIL',
  'BHMS_E2E_AUDIT_DENIED_PASSWORD',
  'BHMS_E2E_PROPERTY_ID',
  'BHMS_E2E_AUDIT_OTHER_PROPERTY_ID',
  'BHMS_E2E_AUDIT_GLOBAL_EVENT_ID',
  'BHMS_E2E_AUDIT_PROPERTY_EVENT_ID',
  'BHMS_E2E_AUDIT_OTHER_EVENT_ID',
  'BHMS_E2E_AUDIT_WORKFLOW',
  'BHMS_E2E_AUDIT_INACTIVE_ACTOR_ID',
];

const missing = required.filter((key) => !process.env[key]);

const ready =
  missing.length === 0 && process.env.BHMS_E2E_DATASET === 'preprovisioned';

const propertyId = process.env.BHMS_E2E_PROPERTY_ID;
const eventId = process.env.BHMS_E2E_AUDIT_PROPERTY_EVENT_ID;
const auditPath = `/app/audit?propertyId=${propertyId}`;

const signIn = async (
  page: Page,
  path: string,
  account: 'OWNER' | 'DELEGATE' | 'AUDIT_ONLY' | 'AUDIT_DENIED',
) => {
  await page.goto(path);
  await page
    .getByLabel('Email', { exact: true })
    .fill(process.env[`BHMS_E2E_${account}_EMAIL`]!);
  await page
    .getByLabel('Mật khẩu', { exact: true })
    .fill(process.env[`BHMS_E2E_${account}_PASSWORD`]!);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
};

const panel = (page: Page) =>
  page.getByRole('region', { name: 'Chi tiết sự kiện' });

test('Audit live prerequisites are explicit', () => {
  expect(
    missing,
    'Missing variable names only; no authenticated acceptance was performed.',
  ).toEqual([]);
  expect(process.env.BHMS_E2E_DATASET).toBe('preprovisioned');
  expect(
    new URL(process.env.BHMS_E2E_API_URL ?? 'https://localhost:7296').protocol,
  ).toBe('https:');
});

test.describe('Authenticated Audit read acceptance', () => {
  test.skip(
    !ready,
    'An isolated Audit fixture dataset and environment-supplied credentials are required.',
  );

  test('Owner opens a known global event and closes a direct link within Audit', async ({
    page,
  }) => {
    await signIn(
      page,
      `/app/audit?scope=all&eventId=${process.env.BHMS_E2E_AUDIT_GLOBAL_EVENT_ID}`,
      'OWNER',
    );
    await expect(
      panel(page).getByRole('region', {
        name: 'Thông tin sự kiện',
        exact: true,
      }),
    ).toContainText('Toàn hệ thống');
    await expect(
      page.getByText('Dữ liệu mô phỏng', { exact: true }),
    ).toHaveCount(0);
    await page.getByRole('link', { name: 'Quay lại danh sách' }).click();
    await expect(page).toHaveURL('/app/audit?scope=all&range=recent');
  });

  test('delegated P reader sees a minimized event and workflow subset', async ({
    page,
  }) => {
    await signIn(page, `${auditPath}&eventId=${eventId}`, 'DELEGATE');
    await expect(
      panel(page).getByRole('region', {
        name: 'Thông tin kỹ thuật',
        exact: true,
      }),
    ).toContainText(propertyId!);
    await expect(
      panel(page).getByText('Nội dung thay đổi được ẩn.').first(),
    ).toBeVisible();
    await panel(page).getByRole('link', { name: 'Lịch sử workflow' }).click();
    await expect(page).toHaveURL(/range=history/);
    await expect(page).toHaveURL(new RegExp(`propertyId=${propertyId}`));
    await expect(
      page.getByRole('table', { name: 'Lịch sử thao tác' }),
    ).toBeVisible();
  });

  test('delegated reader cannot inspect a Q event through P', async ({
    page,
  }) => {
    await signIn(
      page,
      `${auditPath}&eventId=${process.env.BHMS_E2E_AUDIT_OTHER_EVENT_ID}`,
      'DELEGATE',
    );
    await expect(
      panel(page).getByText('Không thể xem sự kiện', { exact: true }),
    ).toBeVisible();
    await expect(
      panel(page).getByRole('region', {
        name: 'Thông tin kỹ thuật',
        exact: true,
      }),
    ).toHaveCount(0);
  });

  test('audit-only actor lookup needs no Users administration read', async ({
    page,
  }) => {
    let users = 0;
    page.on('request', (request) => {
      if (
        request.method() === 'GET' &&
        new URL(request.url()).pathname === '/api/v1/users'
      )
        users++;
    });
    await signIn(page, auditPath, 'AUDIT_ONLY');
    await expect(
      page.getByRole('table', { name: 'Lịch sử thao tác' }),
    ).toBeVisible();
    const lookup = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === '/api/v1/audit-events/actors',
    );
    await page
      .getByRole('button', { name: 'Tác nhân Chọn tác nhân', exact: true })
      .click();
    await expect(
      page.getByRole('dialog', { name: 'Tìm tác nhân nhật ký' }),
    ).toBeVisible();
    const actors = (await (await lookup).json()) as {
      items: { id: string; isActive: boolean }[];
    };
    expect(
      actors.items.some(
        (actor) =>
          actor.id === process.env.BHMS_E2E_AUDIT_INACTIVE_ACTOR_ID &&
          !actor.isActive,
      ),
    ).toBe(true);
    await expect(
      page.getByRole('button', { name: /Ngưng hoạt động/ }).first(),
    ).toBeVisible();
    expect(users).toBe(0);
  });

  test('workflow history uses opaque cursor continuation and explicit refresh', async ({
    page,
  }) => {
    const workflow = encodeURIComponent(process.env.BHMS_E2E_AUDIT_WORKFLOW!);
    const searches: URL[] = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.pathname === '/api/v1/audit-events') searches.push(url);
    });
    await signIn(
      page,
      `${auditPath}&workflowReference=${workflow}&range=history&limit=1`,
      'OWNER',
    );
    await expect(
      page.getByRole('table', { name: 'Lịch sử thao tác' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Tiếp', exact: true }).click();
    await expect.poll(() => searches.length).toBe(2);
    expect([...searches[1].searchParams.keys()]).toEqual(['Cursor']);
    await page.getByRole('button', { name: 'Trước', exact: true }).click();
    expect(searches).toHaveLength(2);
    await page.getByRole('button', { name: 'Làm mới' }).click();
    await expect.poll(() => searches.length).toBe(3);
    expect(searches[2].searchParams.has('Cursor')).toBe(false);
  });

  test('denied actor mounts no Audit requests', async ({ page }) => {
    let requests = 0;
    page.on('request', (request) => {
      if (new URL(request.url()).pathname.startsWith('/api/v1/audit-events'))
        requests++;
    });
    await signIn(page, auditPath, 'AUDIT_DENIED');
    await expect(
      page.getByText('Không có quyền truy cập', { exact: false }).first(),
    ).toBeVisible();
    expect(requests).toBe(0);
  });
});
