import { expect, test, type Page } from '@playwright/test';

const propertyId = '10000000-0000-4000-8000-000000000001';
const roleId = '20000000-0000-4000-8000-000000000004';

const openEditor = async (
  page: Page,
  account = 'delegate',
  path = `/app/access/roles/${roleId}?propertyId=${propertyId}`,
) => {
  await page.goto(path);
  await page.getByLabel('Email', { exact: true }).fill(`${account}@local`);
  await page.getByLabel('Mật khẩu').fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(
    page.getByRole('button', { name: 'Lưu thay đổi' }),
  ).toBeEnabled();
};

test('invalid create focuses the toolbar name and leaving restores scroll padding', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openEditor(page);
  await page.getByRole('link', { name: 'Quay lại danh sách' }).click();
  await expect(
    page.getByRole('region', { name: 'Thao tác vai trò' }),
  ).toHaveCount(0);
  const previousPadding = await page.evaluate(
    () => document.documentElement.style.scrollPaddingTop,
  );
  await page.getByRole('tab', { name: 'Vai trò', exact: true }).click();
  await page.getByRole('link', { name: 'Tạo vai trò' }).click();
  const create = page.getByRole('button', { name: 'Tạo vai trò', exact: true });
  await expect(create).toBeEnabled();
  await create.click();
  const name = page.getByLabel('Tên vai trò', { exact: true });
  await expect(name).toBeFocused();
  const bar = (await page
    .getByRole('region', { name: 'Thao tác vai trò' })
    .boundingBox())!;
  const field = (await name.boundingBox())!;
  expect(field.y).toBeGreaterThanOrEqual(bar.y + 4);
  expect(field.y + field.height).toBeLessThanOrEqual(bar.y + bar.height - 4);
  await page.getByRole('link', { name: 'Quay lại danh sách' }).click();
  await expect(
    page.getByRole('region', { name: 'Thao tác vai trò' }),
  ).toHaveCount(0);
  expect(
    await page.evaluate(() => document.documentElement.style.scrollPaddingTop),
  ).toBe(previousPadding);
});

test('scope label is hidden for global roles and retained in other access editors', async ({
  page,
}) => {
  await openEditor(
    page,
    'owner',
    '/app/access/roles/20000000-0000-4000-8000-000000000002?scope=all',
  );
  await expect(page.getByLabel('Phạm vi hiện tại')).toHaveCount(0);
  // Keep the fixture-backed session alive through client-side navigation.
  await page.getByRole('link', { name: 'Quay lại danh sách' }).click();
  await page.getByRole('tab', { name: 'Quyền người dùng', exact: true }).click();
  await page
    .locator(
      'a[href^="/app/access/users/00000000-0000-4000-8000-000000000002"]',
    )
    .click();
  await expect(page.getByLabel('Phạm vi hiện tại')).toBeVisible();
  await expect(page.getByLabel('Phạm vi hiện tại')).toContainText(
    'Quản trị toàn hệ thống',
  );
  await expect(page.getByRole('button', { name: 'Lưu thay đổi' })).toHaveText(
    'Lưu thay đổi',
  );
  await expect(
    page.getByRole('link', { name: 'Quay lại danh sách' }),
  ).toHaveText('Quay lại danh sách');
});

test('permission filtering expands matches and restores groups without losing selections', async ({
  page,
}) => {
  await openEditor(page);
  const finance = page
    .locator('details')
    .filter({ hasText: 'Tài chính vận hành' });
  if ((await finance.getAttribute('open')) !== null)
    await finance.locator('summary').click();
  const query = page.getByRole('textbox', {
    name: 'Tìm theo tên hoặc mã quyền',
  });
  await query.fill('invoice.read');
  await expect(finance).toHaveAttribute('open', '');
  const grant = page.getByRole('checkbox', { name: /invoice\.read/ });
  await grant.check();
  await query.fill('');
  await expect(finance).not.toHaveAttribute('open', '');
  await finance.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(finance).toHaveAttribute('open', '');
  await page.keyboard.press('Space');
  await expect(finance).not.toHaveAttribute('open', '');
  await page.keyboard.press('Enter');
  await expect(grant).toBeChecked();
  const code = page.locator('#role-capability-invoice-read-key');
  await expect(code).toHaveClass('sr-only');
  await page
    .getByRole('checkbox', { name: 'Hiện mã quyền', exact: true })
    .check();
  await expect(code).not.toHaveClass('sr-only');
  await expect(grant).toHaveAccessibleName(/Hóa đơn Xem invoice\.read/);
  await page
    .getByRole('combobox', { name: 'Lọc theo trạng thái cấp quyền' })
    .click();
  await page.getByRole('option', { name: 'Chưa cấp', exact: true }).click();
  await expect(grant).toHaveCount(0);
  await page
    .getByRole('combobox', { name: 'Lọc theo trạng thái cấp quyền' })
    .click();
  await page.getByRole('option', { name: 'Tất cả quyền', exact: true }).click();
  await expect(grant).toBeChecked();
  await query.fill('no-such-permission');
  await expect(page.getByText('Không có quyền phù hợp')).toBeVisible();
  await query.fill('');
  await expect(grant).toBeChecked();
});

for (const { width, zoom } of [
  { width: 320, zoom: 1 },
  { width: 768, zoom: 1 },
  { width: 1280, zoom: 1 },
  { width: 1280, zoom: 2 },
]) {
  test(`role editor focus and sticky save at ${width}px and ${zoom * 100}% reflow`, async ({
    page,
  }) => {
    // Browser zoom reflows the page to a smaller CSS viewport. CSS zoom does
    // not change media queries, so use equivalent viewport dimensions here.
    await page.setViewportSize({ width: width / zoom, height: 800 / zoom });
    await openEditor(page);
    await expect(page.getByLabel('Phạm vi hiện tại')).toHaveCount(0);
    const toolbar = page.getByRole('region', { name: 'Thao tác vai trò' });
    const name = toolbar.getByLabel('Tên vai trò', { exact: true });
    const active = toolbar.getByRole('switch', { name: 'Vai trò hoạt động' });
    const back = toolbar.getByRole('link', { name: 'Quay lại danh sách' });
    const save = toolbar.getByRole('button', { name: 'Lưu thay đổi' });
    const controls = await Promise.all(
      [name, active, back, save].map((control) => control.boundingBox()),
    );
    const center = controls[0]!.y + controls[0]!.height / 2;
    for (const box of controls)
      expect(Math.abs(box!.y + box!.height / 2 - center)).toBeLessThan(1);
    const statusTarget = (await active.locator('..').boundingBox())!;
    expect(statusTarget.height).toBeGreaterThanOrEqual(44);
    expect(statusTarget.width).toBeGreaterThanOrEqual(44);
    await expect(back.locator('svg')).toHaveAttribute('aria-hidden', 'true');
    await expect(save.locator('svg')).toHaveAttribute('aria-hidden', 'true');
    const desktop = width / zoom >= 768;
    await expect(back.locator('span')).toBeVisible({ visible: desktop });
    await expect(save.getByText('Lưu', { exact: true })).toBeVisible({
      visible: desktop,
    });
    await back.focus();
    await expect(
      page.getByRole('tooltip', { name: 'Quay lại danh sách', exact: true }),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await save.hover();
    await expect(
      page.getByRole('tooltip', { name: 'Lưu thay đổi', exact: true }),
    ).toBeVisible();
    await page.mouse.move(0, 0);
    await page.keyboard.press('Escape');
    await name.focus();
    await expect(name).toHaveAttribute('readonly', '');
    const focus = await name.evaluate((input) => {
      const bounds = input.getBoundingClientRect();
      return {
        ring: getComputedStyle(input).boxShadow,
        left: bounds.left,
        clipped: getComputedStyle(input.closest('form')!).overflowX,
      };
    });
    expect(focus.ring).not.toBe('none');
    expect(focus.left).toBeGreaterThan(4);
    expect(focus.clipped).toBe('visible');
    await page.screenshot({
      path: `test-results/role-focus-${width}-${zoom}.png`,
    });
    await page
      .getByRole('checkbox', { name: 'Hiện mã quyền', exact: true })
      .check();
    const closedGroups = page.locator('details:not([open]) > summary');
    while (await closedGroups.count()) await closedGroups.first().click();
    const last = page.getByRole('checkbox', {
      name: /report\.financial\.read/,
    });
    await last.scrollIntoViewIfNeeded();
    await last.focus();
    const bar = (await toolbar.boundingBox())!;
    const header = (await page.locator('header').boundingBox())!;
    expect(bar.y).toBeGreaterThanOrEqual(header.y + header.height - 1);
    const field = (await last.boundingBox())!;
    expect(field.y).toBeGreaterThanOrEqual(bar.y + bar.height);
    const target = (await last.locator('..').boundingBox())!;
    expect(target.height).toBeGreaterThanOrEqual(44);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/role-toolbar-${width}-${zoom}.png`,
    });
    await last.setChecked(!(await last.isChecked()));
    const saveBounds = (await save.boundingBox())!;
    expect(saveBounds.y).toBeGreaterThanOrEqual(bar.y);
    expect(saveBounds.y + saveBounds.height).toBeLessThanOrEqual(800 / zoom);
    const before = await page.evaluate(() => window.scrollY);
    // Click the visible sticky button without Playwright's automatic scroll.
    await page.mouse.click(
      saveBounds.x + saveBounds.width / 2,
      saveBounds.y + saveBounds.height / 2,
    );
    expect(
      Math.abs((await page.evaluate(() => window.scrollY)) - before),
    ).toBeLessThan(2);
    await expect(
      page.getByText('Đã lưu thay đổi.', { exact: true }),
    ).toBeVisible();
  });
}
