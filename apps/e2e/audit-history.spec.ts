import { expect, test, type Page } from './mock-test';

const signIn = async (page: Page, path = '/app/audit?scope=all') => {
  await page.goto(path);
  await page.getByLabel('Email', { exact: true }).fill('owner@local');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(
    path.includes('eventId=') || /\/audit\/[^?]+/.test(path)
      ? page.getByRole('region', { name: 'Chi tiết sự kiện' })
      : page.getByRole('table', { name: 'Lịch sử thao tác' }),
  ).toBeVisible();
  // The development-only query launcher is not part of the operational surface.
  await page.addStyleTag({
    content: '.tsqd-parent-container { display: none !important; }',
  });
};

const selectAudit = async (page: Page, label: string, option: string) => {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
};

const searchCode = async (page: Page, label: string, value: string) => {
  await page.getByRole('combobox', { name: label, exact: true }).click();
  await page
    .getByRole('combobox', {
      name: `Tìm ${label.toLocaleLowerCase('vi-VN')}`,
      exact: true,
    })
    .fill(value);
  await page.getByRole('option', { name: value, exact: true }).click();
};

for (const width of [375, 1440]) {
  test(`neutral references render Vietnamese access values at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await signIn(page);
    // Change only this browser's synthetic fixture; no application test endpoint is added.
    const eventId = await page.evaluate(async () => {
      const source = '/src/testing/mocks/audit-fixtures.ts';
      const { auditFixtureDetails } = await import(source);
      const record = auditFixtureDetails[0];
      const p = '11111111-1111-4111-8111-111111111111';
      const q = '22222222-2222-4222-8222-222222222222';
      const role = '33333333-3333-4333-8333-333333333333';
      record.event.action = 'access.user.replace';
      record.event.resource.type = 'User';
      record.changes = [
        {
          name: 'Assignments',
          before: `${p}:${role}:billing.manage`,
          after: `${p}:${role}:billing.manage;${q}:${role}:invoice.manage`,
          isRedacted: false,
        },
        {
          name: 'IsGlobalOwner',
          before: 'False',
          after: 'False',
          isRedacted: false,
        },
      ];
      record.references = [
        {
          type: 'Property',
          id: p,
          propertyId: p,
          current: { code: 'P1', name: 'Riverside' },
        },
        {
          type: 'Property',
          id: q,
          propertyId: q,
          current: { code: 'P2', name: 'Garden' },
        },
        {
          type: 'Role',
          id: role,
          propertyId: p,
          current: { code: null, name: 'Cashier' },
        },
        { type: 'Role', id: role, propertyId: q, current: null },
      ];

      return record.event.id as string;
    });
    const lookups: string[] = [];
    page.on('request', (request) => {
      const path = new URL(request.url()).pathname;
      if (
        path.startsWith('/api/v1/') &&
        !path.startsWith('/api/v1/audit-events')
      )
        lookups.push(path);
    });
    await page.locator(`a[href*="/app/audit/${eventId}"]`).first().click();
    const table = page.getByRole('table', { name: 'Thay đổi của sự kiện' });
    await expect(table).toContainText('Riverside');
    await expect(table).toContainText('Garden');
    await expect(table).toContainText('Cashier');
    await expect(table).toContainText('Quản lý · Hóa đơn');
    await expect(table).not.toContainText('invoice.manage');
    await expect(table).not.toContainText('billing.manage');
    await expect(table).not.toContainText(
      '11111111-1111-4111-8111-111111111111',
    );
    await expect(table).not.toContainText(
      '22222222-2222-4222-8222-222222222222',
    );
    const beforeWidth = (await table
      .getByRole('columnheader', { name: 'Trước', exact: true })
      .boundingBox())!.width;
    const afterWidth = (await table
      .getByRole('columnheader', { name: 'Sau', exact: true })
      .boundingBox())!.width;
    expect(Math.abs(beforeWidth - afterWidth)).toBeLessThanOrEqual(2);
    const scrollRegion = page.getByRole('region', {
      name: 'Thay đổi của sự kiện — cuộn ngang',
      exact: true,
    });
    await scrollRegion.focus();
    await expect(scrollRegion).toBeFocused();
    await expect(
      page.getByText(
        'Tên khu trọ, vai trò và nhân viên trong phần quyền là tên hiện tại khi tra cứu.',
      ),
    ).toBeVisible();
    await expect(table).toContainText(
      'ID: 33333333-3333-4333-8333-333333333333',
    );
    const disclosure = page
      .locator('summary')
      .filter({ hasText: 'Chi tiết kỹ thuật' });
    const technical = page.getByRole('table', {
      name: 'Giá trị kỹ thuật của thay đổi',
      includeHidden: true,
    });
    await expect(technical).toBeHidden();
    await page.screenshot({
      path: testInfo.outputPath('access-values-collapsed.png'),
      fullPage: true,
    });
    await disclosure.focus();
    await page.keyboard.press('Enter');
    await expect(disclosure).toBeFocused();
    await expect(technical).toBeVisible();
    await expect(technical).toContainText('billing.manage');
    await expect(technical).toContainText('invoice.manage');
    await page.screenshot({
      path: testInfo.outputPath('access-values-expanded.png'),
      fullPage: true,
    });
    await page.keyboard.press('Enter');
    await expect(technical).toBeHidden();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    expect(lookups).toEqual([]);
  });
}

test(
  'current actor names and Vietnamese labels work before actor selection',
  { tag: '@smoke' },
  async ({ page }) => {
    const lookups: string[] = [];
    page.on('request', (request) => {
      const path = new URL(request.url()).pathname;
      if (path === '/api/v1/audit-events/actors' || path === '/api/v1/users')
        lookups.push(path);
    });
    await signIn(page);
    const table = page.getByRole('table', { name: 'Lịch sử thao tác' });
    await expect(
      table.getByRole('columnheader', { name: 'Mã lý do', exact: true }),
    ).toHaveCount(0);
    const deniedRow = table
      .getByRole('row')
      .filter({ hasText: 'insufficient_capability' });
    await expect(
      deniedRow.getByRole('cell').filter({ hasText: 'Bị từ chối' }),
    ).toContainText('insufficient_capability');
    await expect(
      table.getByText('Nguyễn Minh An', { exact: true }),
    ).toBeVisible();
    await expect(
      table.getByText('Chủ hệ thống', { exact: true }).first(),
    ).toBeVisible();
    await selectAudit(page, 'Hành động', 'Cập nhật khu trọ');
    await page.getByRole('button', { name: 'Áp dụng bộ lọc' }).click();
    await expect(page).toHaveURL(/action=property.update/);
    await expect(
      page.getByRole('button', { name: /Hành động: Cập nhật khu trọ/ }),
    ).toBeVisible();
    expect(lookups).toEqual([]);
    await table
      .getByRole('link', { name: /Xem chi tiết sự kiện/ })
      .first()
      .click();
    const detail = page.getByRole('region', { name: 'Chi tiết sự kiện' });
    await expect(
      detail.getByRole('definition').filter({ hasText: 'Chủ hệ thống' }),
    ).toBeVisible();
    await expect(detail.getByText('Địa chỉ', { exact: true })).toBeVisible();
    await expect(
      detail.getByText('Có ghi nhận', { exact: true }),
    ).toBeVisible();
    expect(lookups).toEqual([]);
  },
);

for (const [width, mode] of [
  [375, 'light'],
  [768, 'dark'],
  [1024, 'light'],
  [1440, 'light'],
] as const) {
  test(`Audit nested filter panels at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await signIn(page);
    const form = page.getByRole('form', { name: 'Bộ lọc nhật ký' });
    const advanced = form.getByRole('button', { name: /Bộ lọc nâng cao/ });

    const capture = async (state: string, headers = [advanced]) => {
      await page.evaluate(() => window.scrollTo(0, 0));
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);

      for (const header of headers) {
        const box = await header.boundingBox();
        expect(box!.height).toBeGreaterThanOrEqual(44);
        expect(
          await header.evaluate(
            (element) => element.scrollWidth <= element.clientWidth,
          ),
        ).toBe(true);
      }

      await page.screenshot({
        path: testInfo.outputPath(`audit-panels-${width}-${state}.png`),
        fullPage: true,
      });
    };

    await expect(advanced).toHaveAttribute('aria-expanded', 'false');
    await capture('collapsed');
    await advanced.click();
    const outer = form.getByRole('region', { name: /Bộ lọc nâng cao/ });
    const technical = outer.getByRole('button', { name: 'Nhập ID chính xác' });
    await expect(technical).toHaveAttribute('aria-expanded', 'false');
    await capture('advanced', [advanced, technical]);
    await technical.click();
    const inner = outer.getByRole('region', { name: 'Nhập ID chính xác' });
    await expect(
      inner.getByLabel('ID tài nguyên', { exact: true }),
    ).toBeVisible();
    const outerBox = await outer.boundingBox();
    const innerBox = await inner.boundingBox();
    expect(innerBox!.x).toBeGreaterThan(outerBox!.x);
    expect(innerBox!.x + innerBox!.width).toBeLessThan(
      outerBox!.x + outerBox!.width,
    );
    await capture('expanded', [advanced, technical]);
  });

  test(`Audit history filters and actor selection at ${width}px with ${mode} system preference`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: mode, reducedMotion: 'reduce' });
    const histories: string[] = [];
    const users: string[] = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.pathname === '/api/v1/audit-events') histories.push(url.search);
      if (url.pathname === '/api/v1/users' && request.method() === 'GET')
        users.push(url.pathname);
    });
    await signIn(page);
    const form = page.getByRole('form', { name: 'Bộ lọc nhật ký' });
    await expect(
      page.getByText('Quản trị toàn hệ thống', { exact: true }),
    ).toHaveCount(0);
    const results = page.getByRole('region', { name: 'Kết quả nhật ký' });
    const refresh = results.getByRole('button', { name: 'Làm mới' });
    await expect(refresh).toBeVisible();
    const refreshBox = await refresh.boundingBox();
    const tableBox = await results.getByRole('table').boundingBox();
    const resultsBox = await results.boundingBox();
    expect(refreshBox!.y + refreshBox!.height).toBeLessThanOrEqual(tableBox!.y);
    expect(refreshBox!.x + refreshBox!.width).toBeCloseTo(
      resultsBox!.x + resultsBox!.width,
      0,
    );
    const primary = form.getByRole('combobox');
    await expect(primary).toHaveCount(3);
    await expect(
      form.getByRole('button', { name: 'Tác nhân Chọn tác nhân', exact: true }),
    ).toBeVisible();

    for (const label of ['Áp dụng bộ lọc', 'Xóa bộ lọc']) {
      const button = form.getByRole('button', { name: label, exact: true });
      await expect(button.locator('svg[aria-hidden="true"]')).toHaveCount(1);
      await expect(button).toBeDisabled();
      const box = await button.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(
        await button.evaluate(
          (element) => element.scrollWidth <= element.clientWidth,
        ),
      ).toBe(true);
    }

    await form
      .getByRole('combobox', { name: 'Hành động', exact: true })
      .click();
    const search = page.getByRole('combobox', {
      name: 'Tìm hành động',
      exact: true,
    });
    await expect(search).toBeFocused();
    await search.fill('cap nhat');
    await expect(
      page.getByRole('button', { name: 'Nhập mã chính xác' }),
    ).toHaveCount(0);
    await expect(
      page.getByRole('option', { name: 'Cập nhật khu trọ', exact: true }),
    ).toBeVisible();
    const overlay = page.getByRole('listbox').locator('..');
    const bounds = await overlay.boundingBox();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
    await page.screenshot({
      path: testInfo.outputPath(`audit-searchable-${width}.png`),
      fullPage: true,
    });
    await page.keyboard.press('Escape');
    await expect(
      form.getByRole('combobox', { name: 'Hành động', exact: true }),
    ).toBeFocused();
    // DESIGN.md deliberately retains one light theme, including under a dark OS preference.
    await expect(page.locator('body')).toHaveCSS(
      'background-color',
      'rgb(255, 255, 255)',
    );
    await expect(
      page.getByLabel('Khoảng thời gian hiệu lực'),
    ).not.toContainText('UTC+07:00');
    const original = histories.length;
    await searchCode(page, 'Hành động', 'Historical.CustomAction');
    await expect(
      form.getByRole('button', { name: 'Áp dụng bộ lọc' }),
    ).toBeEnabled();
    await expect(
      form.getByRole('button', { name: 'Xóa bộ lọc' }),
    ).toBeEnabled();
    expect(histories).toHaveLength(original);
    await page.getByRole('button', { name: 'Áp dụng bộ lọc' }).click();
    await expect(
      page.getByRole('table', { name: 'Lịch sử thao tác' }),
    ).toContainText('Historical.CustomAction');
    await expect(page).toHaveURL(/action=Historical.CustomAction/);
    await expect(
      form.getByRole('button', { name: 'Áp dụng bộ lọc' }),
    ).toBeDisabled();
    await expect(
      form.getByRole('button', { name: 'Xóa bộ lọc' }),
    ).toBeEnabled();
    await page.screenshot({
      path: testInfo.outputPath(`audit-history-${width}-${mode}.png`),
      fullPage: true,
    });
    await page.getByRole('button', { name: 'Xóa bộ lọc', exact: true }).click();
    await page
      .getByRole('button', { name: 'Tác nhân Chọn tác nhân', exact: true })
      .click();
    const picker = page.getByRole('dialog', { name: 'Tìm tác nhân nhật ký' });
    await expect(picker.getByLabel('Tìm tác nhân theo tên')).toBeFocused();
    await picker.getByLabel('Tìm tác nhân theo tên').fill('Minh');
    await picker
      .getByRole('button', {
        name: 'Nguyễn Minh An (Ngưng hoạt động)',
        exact: true,
      })
      .click();
    await expect(picker).toHaveCount(0);
    await expect(
      page.getByRole('button', {
        name: 'Tác nhân Nguyễn Minh An',
        exact: true,
      }),
    ).toBeFocused();
    await page.getByRole('button', { name: 'Áp dụng bộ lọc' }).click();
    await expect(page).toHaveURL(/actorId=/);
    await expect(
      page.getByRole('table', { name: 'Lịch sử thao tác' }),
    ).toContainText('Nguyễn Minh An');
    await page
      .getByRole('link', { name: /^Xem chi tiết sự kiện/ })
      .first()
      .click();
    await expect(
      page.getByRole('region', { name: 'Chi tiết sự kiện' }),
    ).toBeVisible();
    await page.goBack();
    await expect(
      page.getByRole('table', { name: 'Lịch sử thao tác' }),
    ).toContainText('Nguyễn Minh An');
    expect(users).toHaveLength(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: testInfo.outputPath(`audit-actor-${width}-${mode}.png`),
      fullPage: true,
    });
  });
}

test('Audit custom-date errors keep focus on the invalid control and scope switching clears investigation', async ({
  page,
}) => {
  await signIn(page);
  await selectAudit(page, 'Khoảng thời gian', 'Khoảng tùy chọn');
  await page.getByRole('button', { name: 'Áp dụng bộ lọc' }).click();
  await expect(page.getByLabel('Từ thời điểm', { exact: true })).toBeFocused();
  await expect(
    page.getByLabel('Từ thời điểm', { exact: true }),
  ).toHaveAttribute('aria-invalid', 'true');
  await selectAudit(page, 'Khoảng thời gian', '7 ngày gần đây');
  await searchCode(page, 'Hành động', 'Historical.CustomAction');
  await page.getByRole('button', { name: 'Áp dụng bộ lọc' }).click();
  await expect(page).toHaveURL(/action=Historical.CustomAction/);
  await page.getByRole('combobox', { name: /Phạm vi khu trọ:/ }).click();
  await page.getByRole('option', { name: /Khu trọ An Bình/ }).click();
  await expect(page).toHaveURL(
    /\/app\/audit\?propertyId=10000000-0000-4000-8000-000000000001$/,
  );
  await expect(page.getByLabel('Hành động', { exact: true })).toContainText(
    'Tất cả',
  );
  await expect(
    page.getByRole('table', { name: 'Lịch sử thao tác' }),
  ).toBeVisible();
});

test('filter labels hide UUIDs and technical entry preserves exact values', async ({
  page,
}) => {
  const id = '60000000-0000-4000-8000-000000000001';
  await page.setViewportSize({ width: 375, height: 900 });
  await signIn(page, `/app/audit?scope=all&actorId=${id}`);
  const form = page.getByRole('form', { name: 'Bộ lọc nhật ký' });
  await expect(form).not.toContainText(id);
  await expect(
    form.getByRole('button', {
      name: 'Tác nhân Tác nhân đã chọn',
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByLabel('Bộ lọc đã áp dụng')).not.toContainText(id);
  await form
    .getByRole('button', { name: 'Bộ lọc nâng cao', exact: true })
    .click();
  await expect(form.getByLabel('ID tác nhân chính xác')).toHaveCount(0);
  await form
    .getByRole('button', { name: 'Nhập ID chính xác', exact: true })
    .click();
  await expect(form.getByLabel('ID tác nhân chính xác')).toHaveValue(id);
  await form.getByRole('button', { name: 'Xóa bộ lọc', exact: true }).click();
  await expect(page).not.toHaveURL(/actorId=/);
  await expect(
    page.getByRole('table', { name: 'Lịch sử thao tác' }),
  ).toBeVisible();
});

for (const width of [375, 768, 1024, 1440]) {
  test(`selected resource identity inspection and editing at ${width}px`, async ({
    page,
  }, testInfo) => {
    const id = '10000000-0000-4000-8000-000000000002';
    let requests = 0;
    page.on('request', (request) => {
      if (new URL(request.url()).pathname === '/api/v1/audit-events')
        requests++;
    });
    await page.setViewportSize({ width, height: 900 });
    await page
      .context()
      .grantPermissions(['clipboard-read', 'clipboard-write']);
    await signIn(
      page,
      `/app/audit?scope=all&range=history&resourceType=Property&resourceId=${id}`,
    );
    const form = page.getByRole('form', { name: 'Bộ lọc nhật ký' });
    const trigger = form.getByRole('button', { name: /Thông tin tài nguyên/ });
    await expect(trigger).toContainText('B-HIENTAI · Khu B hiện tại');
    await expect(form.getByLabel('ID tài nguyên', { exact: true })).toHaveCount(
      0,
    );
    await trigger.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText(id, { exact: true })).toBeVisible();
    await dialog
      .getByRole('button', { name: 'Sao chép ID tài nguyên' })
      .click();
    await expect(dialog.getByRole('status')).toContainText('Đã sao chép');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(id);
    const box = await dialog.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    await page.screenshot({
      path: testInfo.outputPath(`resource-identity-${width}.png`),
      fullPage: true,
    });
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await trigger.click();
    await dialog.getByRole('button', { name: 'Chỉnh sửa ID' }).click();
    const input = form.getByLabel('ID tài nguyên', { exact: true });
    await expect(input).toHaveValue(id);
    await expect(input).toBeFocused();
    await expect(
      form.getByRole('button', { name: 'Áp dụng bộ lọc' }),
    ).toBeDisabled();
    expect(requests).toBe(1);
    const advanced = form.getByRole('region', { name: /Bộ lọc nâng cao/ });
    await expect(advanced).toContainText('B-HIENTAI · Khu B hiện tại');
    await expect(advanced).toContainText('ID: 10000000…00000002');
    const summary = advanced.getByRole('group', { name: 'Tài nguyên đã chọn' });
    const edit = summary.getByRole('button', { name: 'Chỉnh sửa ID' });
    const summaryCopy = summary.getByRole('button', {
      name: 'Sao chép ID tài nguyên',
    });
    await expect(edit).toHaveText('');
    const summaryBox = await summary.boundingBox();
    const editBox = await edit.boundingBox();
    const copyBox = await summaryCopy.boundingBox();
    expect(summaryBox!.height).toBe(44);
    expect(editBox!.y).toBe(copyBox!.y);
    await edit.focus();
    await edit.hover();
    await expect
      .poll(() =>
        edit
          .locator('span.relative')
          .evaluate((element) => getComputedStyle(element, '::after').opacity),
      )
      .toBe('1');
    await page.screenshot({
      path: testInfo.outputPath(`resource-summary-${width}.png`),
      fullPage: true,
    });
    await summaryCopy.click();
    const copyStatus = advanced.getByRole('status', {
      name: 'Trạng thái sao chép ID',
    });
    await expect(copyStatus).toHaveText('Đã sao chép ID tài nguyên.');
    expect((await summary.boundingBox())!.height).toBe(44);
    await expect(copyStatus).toBeEmpty({ timeout: 5000 });
    await summaryCopy.click();
    await expect(copyStatus).toHaveText('Đã sao chép ID tài nguyên.');
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await form.getByRole('button', { name: 'Xóa ID tài nguyên' }).click();
    await expect(page).not.toHaveURL(/resourceId=/);
  });
}

const openCalendarTimePanel = async (
  calendar: ReturnType<Page['getByRole']>,
  width: number,
) => {
  if (width < 640) {
    await calendar.getByRole('tab', { name: 'Giờ', exact: true }).click();
    await expect(
      calendar.getByRole('tabpanel', { name: 'Chọn ngày', exact: true }),
    ).toBeHidden();
  } else {
    const dateBox = await calendar
      .getByRole('tabpanel', { name: 'Chọn ngày', exact: true })
      .boundingBox();
    const timeBox = await calendar
      .getByRole('listbox', { name: 'Giờ (24 giờ)', exact: true })
      .boundingBox();
    expect(timeBox!.x).toBeGreaterThan(dateBox!.x + dateBox!.width);
  }
};

for (const width of [375, 768, 1024, 1440]) {
  test(`Audit event detail navigation, scope and layout at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
    let listRequests = 0,
      detailRequests = 0;
    page.on('request', (request) => {
      const path = new URL(request.url()).pathname;
      if (path === '/api/v1/audit-events') listRequests++;
      if (/\/api\/v1\/audit-events\/[a-f\d-]+$/.test(path)) detailRequests++;
    });
    await signIn(page);
    expect(detailRequests).toBe(0);
    const eventId = '50000000-0000-4000-8000-000000000002';
    const opener = page.getByRole('link', {
      name: new RegExp(`Xem chi tiết sự kiện ${eventId}`),
    });
    await opener.scrollIntoViewIfNeeded();
    await opener.focus();
    const originalLists = listRequests;
    const originalScroll = await page.evaluate(
      () => document.scrollingElement?.scrollTop,
    );
    await page.keyboard.press('Enter');
    const panel = page.getByRole('region', { name: 'Chi tiết sự kiện' });
    await expect(
      panel.getByText('Dữ liệu kiểm tra tổng hợp', { exact: true }),
    ).toBeVisible();
    expect(detailRequests).toBe(1);
    expect(listRequests).toBe(originalLists);
    await expect(page).toHaveURL(new RegExp(`/app/audit/${eventId}\\?`));
    await expect(
      page.getByRole('heading', { level: 1, name: 'Chi tiết sự kiện' }),
    ).toHaveClass(/sr-only/);
    await expect(
      panel.getByRole('table', { name: 'Thay đổi của sự kiện' }),
    ).toBeVisible();
    await expect(
      page.getByRole('dialog', { name: 'Chi tiết sự kiện' }),
    ).toHaveCount(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: testInfo.outputPath(`audit-event-${width}.png`),
      fullPage: false,
    });
    const permissionsTrigger = panel.getByRole('button', {
      name: 'Chi tiết quyền',
    });
    await permissionsTrigger.scrollIntoViewIfNeeded();
    await permissionsTrigger.focus();
    const eventScroll = await page.evaluate(() => window.scrollY);
    await page.keyboard.press('Enter');
    const sheet = page.getByRole('dialog', {
      name: 'Quyền tác nhân tại thời điểm sự kiện',
    });
    await expect(sheet).toBeVisible();
    expect(await page.evaluate(() => window.scrollY)).toBe(eventScroll);
    await expect(sheet.getByText('Khu trọ · Quản lý')).toBeVisible();
    await expect(sheet.locator('li[class~="text-primary"]')).toHaveText(
      'Quản lý',
    );
    const sheetBox = (await sheet.boundingBox())!;
    // The app reserves a stable root scrollbar gutter, outside the content area.
    const contentWidth = await page
      .locator('body')
      .evaluate((element) => element.getBoundingClientRect().width);
    expect(sheetBox.width).toBe(Math.min(contentWidth, 560));
    expect(sheetBox.x).toBe(Math.max(0, contentWidth - 560));
    const closeSheet = sheet.getByRole('button', { name: 'Đóng', exact: true });
    const body = sheet.getByRole('region', {
      name: 'Nội dung quyền đã ghi nhận',
    });
    await closeSheet.focus();
    await page.keyboard.press('Tab');
    await expect(body).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(closeSheet).toBeFocused();
    const header = sheet.getByRole('heading', {
      name: 'Quyền tác nhân tại thời điểm sự kiện',
    });
    const headerTop = (await header.boundingBox())!.y;
    await body.focus();
    await body.press('End');
    await expect(closeSheet).toBeVisible();
    expect((await header.boundingBox())!.y).toBe(headerTop);
    await body.press('Home');
    await page.screenshot({
      path: testInfo.outputPath(`audit-permissions-${width}.png`),
      fullPage: false,
    });
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);
    await expect(permissionsTrigger).toBeFocused();
    await permissionsTrigger.click();
    await closeSheet.click();
    await expect(sheet).toHaveCount(0);
    await expect(permissionsTrigger).toBeFocused();
    await page.goBack();
    await expect(panel).toHaveCount(0);
    await expect(opener).toBeFocused();
    expect(
      await page.evaluate(() => document.scrollingElement?.scrollTop),
    ).toBe(originalScroll);
    await page.goForward();
    await expect(
      panel.getByText('Dữ liệu kiểm tra tổng hợp', { exact: true }),
    ).toBeVisible();
    expect(detailRequests).toBe(2);
    expect(listRequests).toBe(originalLists);
    await panel.getByRole('link', { name: 'Lịch sử workflow' }).click();
    await expect(panel).toHaveCount(0);
    await expect(page).toHaveURL(/workflowReference=synthetic-workflow-1/);
    await expect(page).toHaveURL(/range=history/);
    await expect(
      page.getByRole('table', { name: 'Lịch sử thao tác' }),
    ).toBeVisible();
  });
}

test('legacy direct event redirects and 200% zoom geometry preserve usable layout', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await signIn(
    page,
    '/app/audit?scope=all&eventId=50000000-0000-4000-8000-000000000005',
  );
  const panel = page.getByRole('region', { name: 'Chi tiết sự kiện' });
  await expect(panel.getByText('Nội dung thay đổi được ẩn.')).toBeVisible();
  // Native 200% zoom on a 1440x1000 display has a 720x500 CSS viewport at DPR 2.
  await page.setViewportSize({ width: 720, height: 500 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 720,
    height: 500,
    deviceScaleFactor: 2,
    mobile: false,
  });
  expect(await page.evaluate(() => [innerWidth, devicePixelRatio])).toEqual([
    720, 2,
  ]);
  expect(
    await panel.evaluate(
      (element) => element.scrollWidth <= element.clientWidth,
    ),
  ).toBe(true);
  await (await pageAction(page, 'Quay lại danh sách')).click();
  await expect(panel).toHaveCount(0);
  await expect(page).toHaveURL('/app/audit?scope=all&range=recent');
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath('audit-zoom-200.png'),
    fullPage: false,
  });
});

const pageAction = async (page: Page, label: string) => {
  const direct = page.getByRole('link', { name: label, exact: true });
  if (await direct.isVisible()) return direct;
  await page
    .getByRole('button', { name: 'Thêm thao tác trang', exact: true })
    .click();

  return direct.or(page.getByRole('menuitem', { name: label, exact: true }));
};

for (const width of [375, 1440]) {
  test(`contextual Audit header, compact chips and history overflow at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    const source =
      '/app/access/roles/20000000-0000-4000-8000-000000000002?scope=all';
    await page.goto(source);
    await page.getByLabel('Email', { exact: true }).fill('owner@local');
    await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
    await page.getByRole('button', { name: 'Đăng nhập' }).click();
    await expect(page.getByLabel('Tên vai trò', { exact: true })).toHaveValue(
      'Manager',
    );
    await page.addStyleTag({
      content: '.tsqd-parent-container { display: none !important; }',
    });
    const history = await pageAction(page, 'Lịch sử vai trò');
    await expect(history.locator('svg')).toHaveCount(1);
    await page.screenshot({
      path: testInfo.outputPath(`role-history-${width}.png`),
      fullPage: true,
    });
    await history.click();
    const form = page.getByRole('form', { name: 'Bộ lọc nhật ký' });
    await expect(form).toBeVisible();
    const back = page
      .getByRole('group', { name: 'Thao tác trang', exact: true })
      .getByRole('link', { name: 'Quay lại tài nguyên' });
    await expect(back).toHaveAttribute('href', source);
    await expect(back).toHaveText('Quay lại');
    await expect(back.locator('svg')).toHaveCount(1);
    await expect(
      page.getByRole('button', { name: 'Về nhật ký chung' }),
    ).toHaveCount(0);
    const chips = form.getByLabel('Bộ lọc đã áp dụng');
    const apply = form.getByRole('button', { name: 'Áp dụng bộ lọc' });
    const chipBox = await chips.boundingBox();
    const applyBox = await apply.boundingBox();
    const formBox = await form.boundingBox();
    const backBox = await back.boundingBox();
    expect(chipBox!.y + chipBox!.height).toBeLessThan(applyBox!.y);
    expect(backBox!.y + backBox!.height).toBeLessThan(formBox!.y);
    await expect(chips.getByRole('button').first()).toHaveCSS(
      'font-size',
      '12px',
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: testInfo.outputPath(`audit-contextual-${width}.png`),
      fullPage: true,
    });
    await back.click();
    await expect(page).toHaveURL(source);
  });
}

test('Property and exact Building history retain contextual return navigation', async ({
  page,
}) => {
  await signIn(page);
  await page
    .getByRole('link', { name: 'Khu trọ và phòng', exact: true })
    .click();
  await page
    .getByRole('link', { name: 'A · Khu trọ An Bình', exact: true })
    .click();
  await (await pageAction(page, 'Lịch sử thao tác')).click();
  await expect(page).toHaveURL(
    /propertyId=10000000-0000-4000-8000-000000000001/,
  );
  await expect(page).not.toHaveURL(/resourceType=/);
  await expect(page).toHaveURL(/range=recent/);
  await page.getByRole('link', { name: 'Quay lại tài nguyên' }).click();
  await page.getByRole('tab', { name: 'Theo cấu trúc', exact: true }).click();
  await page
    .getByRole('link', { name: 'Chi tiết tòa nhà B1', exact: true })
    .click();
  await (await pageAction(page, 'Lịch sử thao tác')).click();
  await expect(page).toHaveURL(/resourceType=Building/);
  await expect(page).toHaveURL(
    /resourceId=30000000-0000-4000-8000-000000000001/,
  );
  await expect(page).toHaveURL(/range=history/);
  await expect(
    page.getByText('Không có sự kiện phù hợp', { exact: true }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Quay lại tài nguyên' }).click();
  await expect(page).toHaveURL(
    /\/buildings\/30000000-0000-4000-8000-000000000001/,
  );
});

test('dirty User profile keeps its draft before opening actor activity', async ({
  page,
}) => {
  await page.goto('/app/users/00000000-0000-4000-8000-000000000002?scope=all');
  await page.getByLabel('Email', { exact: true }).fill('owner@local');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await page
    .getByRole('button', { name: 'Chỉnh sửa hồ sơ', exact: true })
    .click();
  await page
    .getByLabel('Tên hiển thị', { exact: true })
    .fill('Retained Audit draft');
  await (await pageAction(page, 'Lịch sử về người dùng')).click();
  const guard = page.getByRole('alertdialog', {
    name: 'Bỏ thay đổi chưa lưu?',
  });
  await expect(guard).toBeVisible();
  await guard.getByRole('button', { name: 'Ở lại' }).click();
  await expect(page.getByLabel('Tên hiển thị', { exact: true })).toHaveValue(
    'Retained Audit draft',
  );
  await (await pageAction(page, 'Thao tác của người dùng')).click();
  await guard.getByRole('button', { name: 'Bỏ thay đổi', exact: true }).click();
  await expect(page).toHaveURL(/actorId=00000000-0000-4000-8000-000000000002/);
  await expect(page).not.toHaveURL(/resourceId=/);
  await expect(page).toHaveURL(/range=recent/);
});

test('keyboard-only filters, actor picker and cursor controls remain operable', async ({
  page,
}) => {
  let searches = 0;
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === '/api/v1/audit-events') searches++;
  });
  await signIn(page, '/app/audit?scope=all&limit=1');
  const next = page.getByRole('button', { name: 'Tiếp', exact: true });
  await next.focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => searches).toBe(2);
  const previous = page.getByRole('button', { name: 'Trước', exact: true });
  await expect(previous).toBeEnabled();
  await previous.focus();
  await page.keyboard.press('Enter');
  await expect(previous).toBeDisabled();
  expect(searches).toBe(2);
  await page.getByRole('combobox', { name: 'Hành động', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('combobox', { name: 'Tìm hành động', exact: true }),
  ).toBeFocused();
  await page.keyboard.type('property.update');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  expect(searches).toBe(2);
  await expect(
    page.getByRole('combobox', { name: 'Hành động', exact: true }),
  ).toBeFocused();
  await page
    .getByRole('button', { name: 'Tác nhân Chọn tác nhân', exact: true })
    .focus();
  await page.keyboard.press('Enter');
  const picker = page.getByRole('dialog', { name: 'Tìm tác nhân nhật ký' });
  await expect(picker.getByLabel('Tìm tác nhân theo tên')).toBeFocused();
  await page.keyboard.type('Minh');
  const actor = picker.getByRole('button', {
    name: 'Nguyễn Minh An (Ngưng hoạt động)',
    exact: true,
  });
  await expect(actor).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(actor).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(picker).toHaveCount(0);
  await page.getByRole('button', { name: 'Áp dụng bộ lọc' }).focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => searches).toBe(3);
  await expect(
    page.getByRole('table', { name: 'Lịch sử thao tác' }),
  ).toContainText('Nguyễn Minh An');
});

test(
  'canonical detail loads without list requests and retains cursor traversal on return',
  { tag: '@smoke' },
  async ({ page }) => {
    let lists = 0;
    page.on('request', (request) => {
      if (new URL(request.url()).pathname === '/api/v1/audit-events') lists++;
    });
    await signIn(
      page,
      '/app/audit/50000000-0000-4000-8000-000000000002?scope=all&limit=1',
    );
    await expect(
      page.getByRole('table', { name: 'Thay đổi của sự kiện' }),
    ).toBeVisible();
    expect(lists).toBe(0);
    await (await pageAction(page, 'Quay lại danh sách')).click();
    await expect(
      page.getByRole('table', { name: 'Lịch sử thao tác' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Tiếp', exact: true }).click();
    await expect(
      page.getByRole('button', { name: 'Trước', exact: true }),
    ).toBeEnabled();
    await expect.poll(() => lists).toBe(2);
    const opener = page.getByRole('link', { name: /^Xem chi tiết sự kiện/ });
    const eventHref = await opener.getAttribute('href');
    await opener.scrollIntoViewIfNeeded();
    const tableScroller = page.getByRole('region', {
      name: 'Lịch sử thao tác — cuộn ngang',
      exact: true,
    });
    const horizontalScroll = await tableScroller.evaluate(
      (element) => element.scrollLeft,
    );
    await opener.click();
    await expect(page).toHaveURL(eventHref!);
    await expect(
      page.getByRole('region', { name: 'Chi tiết sự kiện' }),
    ).toBeVisible();
    await (await pageAction(page, 'Quay lại danh sách')).click();
    await expect(
      page.getByRole('button', { name: 'Trước', exact: true }),
    ).toBeEnabled();
    await expect(opener).toBeFocused();
    expect(await tableScroller.evaluate((element) => element.scrollLeft)).toBe(
      horizontalScroll,
    );
    expect(lists).toBe(2);
    await page.getByRole('combobox', { name: /Phạm vi khu trọ:/ }).click();
    await page.getByRole('option', { name: /Khu trọ An Bình/ }).click();
    await expect(page).toHaveURL(
      /\/app\/audit\?propertyId=10000000-0000-4000-8000-000000000001$/,
    );
  },
);

for (const width of [375, 768, 1024, 1440]) {
  test(`custom Audit calendar matches the workspace at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await signIn(page);
    await selectAudit(page, 'Khoảng thời gian', 'Khoảng tùy chọn');
    await page
      .getByLabel('Từ thời điểm', { exact: true })
      .fill('2026-10-15T09:30');
    await page
      .getByLabel('Đến trước thời điểm', { exact: true })
      .fill('2026-10-21T18:00');
    const trigger = page.getByRole('button', {
      name: 'Chọn từ thời điểm',
      exact: true,
    });
    await trigger.click();
    const calendar = page.getByRole('dialog', {
      name: 'Chọn từ thời điểm',
      exact: true,
    });
    await expect(calendar.getByRole('grid')).toBeVisible();
    await expect(
      calendar.getByRole('button', { name: /15 tháng 10/ }),
    ).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(page.getByLabel('Từ thời điểm', { exact: true })).toHaveValue(
      '2026-10-16T09:30',
    );
    await expect(page).not.toHaveURL(/fromUtc=/);
    const box = await calendar.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    await page.screenshot({
      path: testInfo.outputPath(`audit-calendar-${width}.png`),
      fullPage: true,
    });
    await calendar
      .getByRole('button', { name: 'Chọn năm', exact: true })
      .click();
    await page.screenshot({
      path: testInfo.outputPath(`audit-calendar-years-${width}.png`),
      fullPage: true,
    });
    await calendar.getByRole('button', { name: '2020', exact: true }).click();
    await page.screenshot({
      path: testInfo.outputPath(`audit-calendar-months-${width}.png`),
      fullPage: true,
    });
    await calendar
      .getByRole('button', { name: 'Tháng 2', exact: true })
      .click();
    await calendar.getByRole('button', { name: /29 tháng 2.*2020/ }).click();
    await openCalendarTimePanel(calendar, width);
    const hours = calendar.getByRole('listbox', {
      name: 'Giờ (24 giờ)',
      exact: true,
    });
    const minutes = calendar.getByRole('listbox', {
      name: 'Phút',
      exact: true,
    });
    await hours.focus();
    await page.keyboard.type('06', { delay: 40 });
    await expect(hours).toHaveAttribute('data-wheel-value', '06');
    await minutes.focus();
    await page.keyboard.type('15', { delay: 40 });
    await expect(minutes).toHaveAttribute('data-wheel-value', '15');
    const timeBox = await hours.boundingBox();
    expect(timeBox!.height).toBe(192);
    await expect(
      minutes.getByRole('option', { name: '15', selected: true }),
    ).toHaveAttribute('aria-selected', 'true');
    await page.screenshot({
      path: testInfo.outputPath(`audit-calendar-time-${width}.png`),
      fullPage: true,
    });
    await expect(page.getByLabel('Từ thời điểm', { exact: true })).toHaveValue(
      '2020-02-29T06:15',
    );
    await calendar
      .getByRole('button', { name: 'Hôm nay', exact: true })
      .click();
    await expect(page.getByLabel('Từ thời điểm', { exact: true })).toHaveValue(
      /T06:15$/,
    );
    await expect(calendar.locator('[aria-current="date"]')).toHaveCount(1);
    await calendar
      .getByRole('button', { name: 'Bây giờ', exact: true })
      .click();
    await expect(page).not.toHaveURL(/fromUtc=/);
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await page
      .getByLabel('Từ thời điểm', { exact: true })
      .fill('2026-10-16T09:30');
    await page.getByRole('button', { name: 'Áp dụng bộ lọc' }).click();
    await expect(page).toHaveURL(/fromUtc=/);
  });
}

const openWheelInvestigation = async (page: Page) => {
  await signIn(page);
  await selectAudit(page, 'Khoảng thời gian', 'Khoảng tùy chọn');
  await page
    .getByLabel('Từ thời điểm', { exact: true })
    .fill('2026-10-15T09:30');
  await page
    .getByLabel('Đến trước thời điểm', { exact: true })
    .fill('2026-10-21T18:00');
  await page
    .getByRole('button', { name: 'Chọn từ thời điểm', exact: true })
    .click();
  await expect(
    page.getByRole('grid').locator('button[tabindex="0"]'),
  ).toBeFocused();

  return page.getByRole('listbox', { name: 'Giờ (24 giờ)', exact: true });
};

test('direct reference wheels wrap, select and keep Audit edits local', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const hours = await openWheelInvestigation(page);
  await hours.focus();
  await page.keyboard.type('23', { delay: 40 });
  await expect(hours).toHaveAttribute('data-wheel-value', '23');
  await page.keyboard.press('ArrowDown');
  await expect(hours).toHaveAttribute('data-wheel-value', '00');
  await page.keyboard.press('ArrowUp');
  await expect(hours).toHaveAttribute('data-wheel-value', '23');
  await expect(page).not.toHaveURL(/fromUtc=/);
  await page.screenshot({
    path: testInfo.outputPath('direct-reference-wheel.png'),
    fullPage: true,
  });
  await page.keyboard.press('Escape');
  await expect(page.getByLabel('Từ thời điểm', { exact: true })).toHaveValue(
    '2026-10-15T23:30',
  );
});

test('direct reference retains its 3D wheel with reduced motion', async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const hours = await openWheelInvestigation(page);
  await hours.focus();
  await page.keyboard.type('23', { delay: 40 });
  await expect(hours).toHaveAttribute('data-wheel-value', '23');
  await page.keyboard.press('ArrowDown');
  await expect(hours).toHaveAttribute('data-wheel-value', '00');
  await expect(hours.locator('[data-rwp-options]')).toHaveCount(1);
  await page.screenshot({
    path: testInfo.outputPath('direct-reduced-wheel.png'),
    fullPage: true,
  });
});

for (const reducedMotion of ['reduce', 'no-preference'] as const) {
  test(`continuous wheel input settles without remounting in ${reducedMotion}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    const hours = await openWheelInvestigation(page);
    await hours.evaluate((element) => {
      element.setAttribute('data-lifetime-probe', 'original');
    });
    const box = (await hours.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    for (let step = 0; step < 12; step++) await page.mouse.wheel(0, 80);
    await expect(hours).not.toHaveAttribute('data-wheel-value', '09');
    await expect(hours).toHaveAttribute('data-lifetime-probe', 'original');
    await expect
      .poll(() =>
        hours.evaluate((element) => {
          const transform = element.querySelector<HTMLElement>(
            '[data-rwp-highlight-list]',
          )!.style.transform;
          const position =
            -Number(transform.match(/translateY\((-?[\d.]+)px\)/)![1]) / 30;

          return Math.abs(position - Math.round(position));
        }),
      )
      .toBeLessThan(0.001);
    await expect(page).not.toHaveURL(/fromUtc=/);
  });
}

test('audit list omits duplicate current labels while detail retains provenance without directory requests', async ({
  page,
}, testInfo) => {
  const lookups: string[] = [];
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (
      path === '/api/v1/users' ||
      /\/properties\/[^/]+\/(users|roles|buildings|floors|rooms)/.test(path) ||
      path === '/api/v1/access/capabilities'
    )
      lookups.push(path);
  });
  await signIn(page);
  const table = page.getByRole('table', { name: 'Lịch sử thao tác' });
  const row = table.getByRole('row').filter({ hasText: 'B-HIENTAI' });
  await expect(
    row.getByText('B-HIENTAI · Khu B hiện tại', { exact: true }).first(),
  ).toBeVisible();
  await expect(
    row.getByText('Hiện tại: B-HIENTAI · Khu B hiện tại'),
  ).toHaveCount(0);
  await expect(row.getByText('Thông tin hiện tại')).toHaveCount(0);
  await expect(row.getByRole('link')).toHaveCount(1);
  await expect(
    row
      .getByRole('cell', { name: 'Cập nhật khu trọ', exact: true })
      .getByRole('link'),
  ).toHaveCount(0);
  await row.getByRole('cell').filter({ hasText: 'B-HIENTAI' }).first().click();
  const detail = page.getByRole('region', { name: 'Chi tiết sự kiện' });
  await expect(
    detail.getByText('Hiện tại: B-HIENTAI · Khu B hiện tại'),
  ).toHaveCount(0);
  await expect(
    detail.getByText('Thông tin hiện tại', { exact: true }),
  ).toHaveCount(0);
  const trigger = detail.getByRole('button', { name: 'Chi tiết quyền' });
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(
    detail.getByText('Thông tin kỹ thuật', { exact: true }),
  ).toHaveCount(0);
  await page.screenshot({
    path: testInfo.outputPath('detail-collapsed.png'),
    fullPage: true,
  });
  await trigger.focus();
  await page.keyboard.press('Enter');
  const permissions = page.getByRole('dialog', {
    name: 'Quyền tác nhân tại thời điểm sự kiện',
  });
  await expect(permissions.getByText('Owner', { exact: true })).toBeVisible();
  await expect(permissions.getByText('Khu trọ · Quản lý')).toBeVisible();
  await expect(permissions.locator('li[class~="text-primary"]')).toHaveText(
    'Quản lý',
  );
  await expect(
    permissions.getByText('property.manage', { exact: true }),
  ).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(permissions).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath('detail-mobile-expanded.png'),
    fullPage: true,
  });
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.click();
  const sheetBox = (await permissions.boundingBox())!;
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(permissions).toBeVisible();
  await page.mouse.click(250, sheetBox.y + 200);
  await expect(permissions).toHaveCount(0);
  expect(lookups).toEqual([]);
});
