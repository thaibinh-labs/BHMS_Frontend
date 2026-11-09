import type { Locator } from '@playwright/test';

import { expect, smokeAt, test, type Page } from './mock-test';

const P = '10000000-0000-4000-8000-000000000001';

// A wide table fixture makes horizontal restoration observable independently
// of the current sample column widths. Narrow layouts don't scroll the table sideways.
const widenRoomTable = async (
  page: Page,
  horizontal: Locator,
  width: number,
) => {
  if (width < 1024) return;
  await page.addStyleTag({
    content: 'table[aria-label="Danh sách phòng"] { min-width: 1600px; }',
  });
  await horizontal.evaluate((element) => (element.scrollLeft = 120));
};

const expectHorizontalScrollRestored = async (
  horizontal: Locator,
  width: number,
) => {
  if (width < 1024) return;
  await expect
    .poll(() => horizontal.evaluate((element) => element.scrollLeft))
    .toBe(120);
};

for (const width of [375, 1440]) {
  test(
    `room detail return restores list position and filters at ${width}px`,
    { tag: smokeAt(width, 1440) },
    async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/app/properties/${P}?propertyId=${P}`);
      await page.getByLabel('Email', { exact: true }).fill('owner@local');
      await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
      await page
        .getByRole('button', { name: 'Đăng nhập', exact: true })
        .click();
      await expect(
        page.getByRole('button', { name: 'Tạo phòng', exact: true }),
      ).toBeVisible();
      await page.evaluate(async (propertyId) => {
        const source = '/src/testing/mocks/access-fixtures.ts';
        const fixtures = await import(source);
        fixtures.mockRooms.push(
          ...Array.from({ length: 30 }, (_, index) => ({
            id: `50000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
            propertyId,
            buildingId: null,
            floorId: null,
            code: `R${String(index + 1).padStart(3, '0')}`,
            typeLabel: 'Standard',
            area: '25.5',
            currentRentalAmount: '9223372036854775807',
            capacity: 2,
            status: 'available',
            version: 1,
          })),
        );
      }, P);
      await page
        .getByRole('combobox', { name: 'Trạng thái phòng', exact: true })
        .click();
      await page
        .getByRole('option', { name: 'Sẵn sàng cho thuê', exact: true })
        .click();
      await expect(
        page.getByText('30 phòng phù hợp', { exact: true }),
      ).toBeVisible();
      const room = page.getByRole('link', {
        name: 'R013 · Standard',
        exact: true,
      });
      await room.scrollIntoViewIfNeeded();
      await room.focus();
      const horizontal = page.getByRole('region', {
        name: 'Danh sách phòng — cuộn ngang',
        exact: true,
      });

      await widenRoomTable(page, horizontal, width);

      const saved = await page.evaluate(() => window.scrollY);
      expect(saved).toBeGreaterThan(0);
      const url = page.url();
      await page.keyboard.press('Enter');
      await expect(
        page.getByRole('heading', { name: 'Phòng R013', exact: true }),
      ).toBeVisible();
      await page.goBack();
      await expect(page).toHaveURL(url);
      await expect(room).toBeFocused();
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBeCloseTo(saved, 0);
      await expectHorizontalScrollRestored(horizontal, width);

      // A permitted lifecycle command removes the originating row from the active
      // criterion. Returning must focus results rather than a missing room link.
      await room.focus();
      await page.keyboard.press('Enter');
      await expect(
        page.getByRole('heading', { name: 'Phòng R013', exact: true }),
      ).toBeVisible();
      await page.getByRole('button', { name: 'Thêm thao tác trang' }).click();
      await page
        .getByRole('menuitem', { name: 'Ngưng hoạt động', exact: true })
        .click();
      const lifecycle = page.getByRole('dialog', {
        name: 'Ngưng hoạt động phòng',
        exact: true,
      });
      await lifecycle
        .getByLabel('Lý do', { exact: true })
        .fill('Synthetic return regression');
      await lifecycle.getByRole('checkbox').check();
      await lifecycle
        .getByRole('button', { name: 'Xác nhận', exact: true })
        .click();
      // A committed lifecycle read can change the dialog title before final refresh
      // completes. Wait for the editor itself to unmount, regardless of its title.
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(
        page.getByText('Ngưng hoạt động', { exact: true }),
      ).toBeVisible();
      await page.goBack();
      await expect(
        page.getByRole('heading', { name: 'Kết quả phòng', exact: true }),
      ).toBeFocused();
      await expect(
        page.getByRole('link', { name: 'R013 · Standard', exact: true }),
      ).toHaveCount(0);
      await page.getByRole('tab', { name: 'Thông tin', exact: true }).click();
      await expect(page.locator('details')).toHaveCount(0);
      await expect(
        page.getByRole('region', { name: 'Thông tin khu trọ', exact: true }),
      ).toBeVisible();
      await page
        .getByRole('tab', { name: 'Tất cả phòng', exact: true })
        .click();
      await expect(
        page.getByRole('combobox', { name: 'Trạng thái phòng', exact: true }),
      ).toContainText('Sẵn sàng cho thuê');
      const reloadUrl = page.url();
      await page.reload();
      // The in-memory mock session resets on reload; production URL intent survives re-authentication.
      await page.getByLabel('Email', { exact: true }).fill('owner@local');
      await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
      await page
        .getByRole('button', { name: 'Đăng nhập', exact: true })
        .click();
      await expect(
        page.getByRole('combobox', { name: 'Trạng thái phòng', exact: true }),
      ).toContainText('Sẵn sàng cho thuê');
      await expect(page).toHaveURL(reloadUrl);
    },
  );
}
