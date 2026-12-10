import { clickDirectOrFromMenu } from './dialog.helpers';
import { expect, smokeAt, test, type Page } from './mock-test';

test.use({ trace: 'off', video: 'off', screenshot: 'off' });
const P = '10000000-0000-4000-8000-000000000001';
const B = '30000000-0000-4000-8000-000000000001';
const property = `/app/properties/${P}?propertyId=${P}`;
const building = `/app/properties/${P}/buildings/${B}?propertyId=${P}`;

const signIn = async (page: Page, path: string, actor = 'owner') => {
  await page.goto(path);
  await page.getByLabel('Email', { exact: true }).fill(`${actor}@local`);
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  if (path.split('?')[0] === `/app/properties/${P}`)
    await page.getByRole('tab', { name: 'Theo cấu trúc', exact: true }).click();
};

const command = async (page: Page, name: string) => {
  const direct = page.getByRole('button', { name, exact: true });

  if (await direct.isVisible()) await direct.click();
  else {
    await page.getByRole('button', { name: 'Thêm thao tác trang' }).click();
    await page.getByRole('menuitem', { name, exact: true }).click();
  }
};

const noOverflow = async (page: Page) =>
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);

for (const width of [375, 768, 1440]) {
  test(
    `nested Building/Floor create, edit, lifecycle and list return at ${width}px`,
    { tag: smokeAt(width, 1440) },
    async ({ page }, testInfo) => {
      test.setTimeout(60000);
      await page.setViewportSize({ width, height: 1000 });
      const roomRequests: string[] = [];
      page.on('request', (request) => {
        const { pathname } = new URL(request.url());
        if (pathname.startsWith('/api/') && pathname.includes('/rooms'))
          roomRequests.push(request.url());
      });
      await signIn(page, property, 'manager');
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);

      await expect(
        page.getByRole('link', {
          name: 'Chi tiết tòa nhà B1',
          exact: true,
        }),
      ).toBeVisible();
      await page.screenshot({
        path: testInfo.outputPath(`property-detail-${width}.png`),
        fullPage: true,
      });
      const buildingExpand = page.getByRole('button', {
        name: 'B1 · Tòa nhà A',
        exact: true,
      });
      await buildingExpand.focus();
      await expect(buildingExpand).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(buildingExpand).toHaveAttribute('aria-expanded', 'true');
      await noOverflow(page);
      await page
        .getByRole('button', { name: 'Thêm tòa nhà', exact: true })
        .click();
      await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Tạo tòa nhà', exact: true })
        .click();
      await expect(
        page.getByLabel('Mã tòa nhà', { exact: true }),
      ).toBeFocused();
      await page.getByLabel('Mã tòa nhà', { exact: true }).fill('WING');
      await page
        .getByLabel('Tên tòa nhà', { exact: true })
        .fill('Browser Wing');
      await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Tạo tòa nhà', exact: true })
        .click();
      await expect(page.getByRole('dialog')).toBeHidden();
      await page
        .getByRole('link', { name: 'Chi tiết tòa nhà WING', exact: true })
        .focus();
      await page.keyboard.press('Enter');
      await expect(
        page.getByRole('heading', { name: 'WING · Browser Wing', exact: true }),
      ).toBeVisible();
      await page
        .getByRole('button', { name: 'Chỉnh sửa tòa nhà', exact: true })
        .click();
      let dialog = page.getByRole('dialog');
      await expect(
        dialog.getByRole('button', { name: 'Lưu thay đổi' }),
      ).toBeDisabled();
      await dialog
        .getByLabel('Tên tòa nhà', { exact: true })
        .fill('Updated Wing');
      await dialog.getByRole('button', { name: 'Lưu thay đổi' }).click();
      await expect(dialog).toBeHidden();
      await page.getByRole('button', { name: 'Tạo tầng', exact: true }).click();
      await page.getByLabel('Mã tầng', { exact: true }).fill('F1');
      await page.getByLabel('Tên tầng', { exact: true }).fill('Browser Floor');
      await page.getByLabel('Thứ tự hiển thị', { exact: true }).fill('1.5');
      await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Tạo tầng', exact: true })
        .click();
      await expect(
        page.getByLabel('Thứ tự hiển thị', { exact: true }),
      ).toBeFocused();
      await page.getByLabel('Thứ tự hiển thị', { exact: true }).fill('');
      await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Tạo tầng', exact: true })
        .click();
      await expect(page.getByRole('dialog')).toBeHidden();
      await page
        .getByRole('link', { name: 'F1 · Browser Floor', exact: true })
        .click();
      await expect(
        page.getByRole('heading', { name: 'F1 · Browser Floor', exact: true }),
      ).toBeVisible();
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      await expect(page.getByRole('table')).toHaveCount(0);
      await expect(
        page.getByRole('region', { name: 'Cấu trúc', exact: true }),
      ).toBeVisible();
      await page.screenshot({
        path: testInfo.outputPath(`floor-detail-${width}.png`),
        fullPage: true,
      });
      await page
        .getByRole('button', { name: 'Chỉnh sửa tầng', exact: true })
        .click();
      dialog = page.getByRole('dialog');
      await dialog.getByLabel('Thứ tự hiển thị', { exact: true }).fill('0');
      await dialog.getByRole('button', { name: 'Lưu thay đổi' }).click();
      await expect(dialog).toBeHidden();

      for (const name of ['Ngưng hoạt động tầng', 'Kích hoạt lại tầng']) {
        await command(page, name);
        await dialog
          .getByLabel('Lý do', { exact: true })
          .fill('Synthetic Floor transition');
        await dialog.getByRole('checkbox').check();
        await dialog
          .getByRole('button', { name: 'Xác nhận', exact: true })
          .click();
        await expect(dialog).toBeHidden();
      }

      await noOverflow(page);
      await page
        .getByRole('navigation', { name: 'Đường dẫn trang' })
        .getByRole('link', { name: 'Updated Wing', exact: true })
        .click();
      await expect(
        page.getByRole('table', { name: 'Danh sách tầng' }),
      ).toBeVisible();
      await page.getByLabel('Tìm tầng', { exact: true }).fill('Browser');
      await expect(page).toHaveURL(/q=Browser/);
      const floorAction = page.getByRole('link', {
        name: 'Xem chi tiết tầng F1 · Browser Floor',
        exact: true,
      });
      await expect(floorAction).toHaveText('');
      await expect(floorAction.locator('svg')).toHaveCount(1);
      await floorAction.focus();
      await expect(
        page.getByRole('tooltip', { name: 'Xem chi tiết' }),
      ).toBeVisible();
      await floorAction.press('Enter');
      await expect(
        page.getByRole('heading', { name: 'F1 · Browser Floor', exact: true }),
      ).toBeVisible();
      const back = page.getByRole('link', {
        name: 'Quay lại danh sách',
        exact: true,
      });

      await clickDirectOrFromMenu(
        back,
        page.getByRole('button', { name: 'Thêm thao tác trang' }),
        page.getByRole('menuitem', { name: 'Quay lại danh sách', exact: true }),
      );

      await expect(page.getByLabel('Tìm tầng', { exact: true })).toHaveValue(
        'Browser',
      );
      await page.getByLabel('Tìm tầng', { exact: true }).fill('');
      await expect(page).not.toHaveURL(/[?&]q=/);

      await page.screenshot({
        path: testInfo.outputPath(`building-detail-${width}.png`),
        fullPage: true,
      });
      await command(page, 'Ngưng hoạt động tòa nhà');
      await dialog
        .getByLabel('Lý do', { exact: true })
        .fill('Synthetic parent conflict');
      await dialog.getByRole('checkbox').check();
      await dialog
        .getByRole('button', { name: 'Xác nhận', exact: true })
        .click();
      await expect(
        page.locator('[data-notification-type="error"]'),
      ).toContainText('Trạng thái không cho phép thao tác');
      await expect(
        dialog.getByRole('button', { name: 'Kiểm tra cấu trúc' }),
      ).toHaveCount(0);
      await expect(dialog.getByLabel('Lý do', { exact: true })).toHaveValue(
        'Synthetic parent conflict',
      );
      await dialog.getByRole('button', { name: 'Đóng', exact: true }).click();
      await expect(dialog).toBeHidden();
      await noOverflow(page);
      expect(
        roomRequests.every((url) =>
          new URL(url).pathname.startsWith(`/api/v1/properties/${P}/rooms`),
        ),
      ).toBe(true);
      await page.screenshot({
        path: testInfo.outputPath(`floor-list-${width}.png`),
        fullPage: true,
      });
    },
  );
}

test('read-only hierarchy has facts and navigation without commands', async ({
  page,
}) => {
  await signIn(page, building, 'cashier');
  await expect(
    page.getByRole('heading', { name: 'B1 · Tòa nhà A', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Chỉnh sửa tòa nhà' }),
  ).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Tạo tầng' })).toHaveCount(0);
});

test.describe('200 percent zoom-equivalent reflow', () => {
  test.use({ viewport: { width: 720, height: 500 }, deviceScaleFactor: 2 });

  test('hierarchy keyboard editing and discard remain accessible', async ({
    page,
  }, testInfo) => {
    await signIn(page, building);
    await expect(
      page.getByRole('heading', { name: 'B1 · Tòa nhà A', exact: true }),
    ).toBeVisible();
    await noOverflow(page);
    await page.screenshot({
      path: testInfo.outputPath('building-detail-200-percent.png'),
      fullPage: true,
    });
    // With the real Inter font, narrow layouts fold earlier breadcrumb levels away.
    const crumbs = page.getByRole('navigation', { name: 'Đường dẫn trang' });
    await clickDirectOrFromMenu(
      crumbs.getByRole('link', { name: 'Khu trọ An Bình', exact: true }),
      crumbs.getByRole('button', { name: 'Hiển thị các cấp trước' }),
      page.getByRole('menuitem', { name: 'Khu trọ An Bình', exact: true }),
    );
    await page.getByRole('tab', { name: 'Theo cấu trúc', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(
      page.getByRole('region', { name: 'Danh sách tòa nhà' }),
    ).toBeVisible();
    await noOverflow(page);
    await page.screenshot({
      path: testInfo.outputPath('property-detail-200-percent.png'),
      fullPage: true,
    });
    await page
      .getByRole('link', {
        name: 'Chi tiết tòa nhà B1',
        exact: true,
      })
      .focus();
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'Tạo tầng', exact: true }).click();
    await page.getByLabel('Mã tầng', { exact: true }).fill('ZOOM');
    await page.getByLabel('Tên tầng', { exact: true }).fill('Zoom Floor');
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Tạo tầng', exact: true })
      .click();
    await expect(page.getByRole('dialog')).toBeHidden();
    await page
      .getByRole('link', { name: 'ZOOM · Zoom Floor', exact: true })
      .click();
    await expect(
      page.getByRole('heading', { name: 'ZOOM · Zoom Floor', exact: true }),
    ).toBeVisible();
    await expect(page.getByRole('table')).toHaveCount(0);
    await noOverflow(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await page.screenshot({
      path: testInfo.outputPath('floor-detail-200-percent.png'),
      fullPage: true,
    });
    await page
      .getByRole('navigation', { name: 'Đường dẫn trang' })
      .getByRole('link', { name: 'Tòa nhà A', exact: true })
      .click();
    const edit = page.getByRole('button', {
      name: 'Chỉnh sửa tòa nhà',
      exact: true,
    });
    await edit.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Tên tòa nhà', { exact: true }).fill('Zoom draft');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    await expect(edit).toBeFocused();
    await edit.click();
    await expect(dialog.getByLabel('Tên tòa nhà', { exact: true })).toHaveValue(
      'Tòa nhà A',
    );
    await noOverflow(page);
    await expect(dialog).toBeInViewport({ ratio: 1 });
    await page.screenshot({
      path: testInfo.outputPath('building-dialog-200-percent.png'),
      fullPage: true,
    });
    await dialog.getByRole('button', { name: 'Đóng', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(edit).toBeFocused();
  });
});
