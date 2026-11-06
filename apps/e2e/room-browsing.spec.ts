import { expect, test, type Page } from './mock-test';
import { chooseStructureFloor } from './structure-test-helpers';

const P = '10000000-0000-4000-8000-000000000001';
const B = '30000000-0000-4000-8000-000000000001';
const F = '40000000-0000-4000-8000-000000000001';

const overflow = async (page: Page) =>
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);

for (const width of [375, 768, 1024, 1440]) {
  test(`Property tabs and scoped Building/Floor rooms at ${width}px`, async ({
    page,
  }, info) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/app/properties');
    await page.getByLabel('Email', { exact: true }).fill('owner@local');
    await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(
      page.getByRole('link', { name: 'A · Khu trọ An Bình', exact: true }),
    ).toBeVisible();
    await page.evaluate(
      async ({ p, b, f }) => {
        const source = '/src/testing/mocks/access-fixtures.ts';
        const fixtures = await import(source);
        fixtures.mockFloors.push({
          id: f,
          propertyId: p,
          buildingId: b,
          code: 'F1',
          name: 'Tầng 1',
          displayOrder: 1,
          status: 'active',
          version: 1,
        });
        const otherFloorId = '40000000-0000-4000-8000-000000000002';
        fixtures.mockFloors.push({
          id: otherFloorId,
          propertyId: p,
          buildingId: b,
          code: 'F2',
          name: 'Tầng 2',
          displayOrder: 2,
          status: 'active',
          version: 1,
        });
        fixtures.mockRooms.push(
          ...[
            { code: 'P0', buildingId: null, floorId: null },
            { code: 'B0', buildingId: b, floorId: otherFloorId },
            { code: 'F0', buildingId: b, floorId: f },
          ].map((room, index) => ({
            ...room,
            id: `50000000-0000-4000-8000-00000000000${index + 1}`,
            propertyId: p,
            typeLabel: 'Standard',
            area: '25.5',
            currentRentalAmount: '9223372036854775807',
            capacity: 2,
            status: 'available',
            version: 1,
          })),
        );
        fixtures.mockRooms.push({
          id: '50000000-0000-4000-8000-000000000009',
          propertyId: p,
          buildingId: null,
          floorId: null,
          code: 'X'.repeat(32),
          typeLabel: 'Loại phòng dài '.repeat(6).trim(),
          area: '99999999.99',
          currentRentalAmount: '9223372036854775807',
          capacity: 2147483647,
          status: 'inactive',
          version: 1,
        });
      },
      { p: P, b: B, f: F },
    );
    await page
      .getByRole('link', { name: 'A · Khu trọ An Bình', exact: true })
      .click();
    await expect(
      page.getByRole('tab', { name: 'Tất cả phòng', exact: true }),
    ).toHaveAttribute('aria-selected', 'true');
    await expect(
      page.getByRole('link', { name: 'P0 · Standard', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'B0 · Standard', exact: true }),
    ).toBeVisible();
    await overflow(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: info.outputPath(`property-rooms-${width}.png`),
      fullPage: true,
    });
    await page.getByLabel('Tìm mã phòng', { exact: true }).fill('P0');
    await expect(page).toHaveURL(/roomQ=P0/);
    await page.getByRole('tab', { name: 'Theo cấu trúc', exact: true }).click();
    await expect(page).toHaveURL(/tab=structure/);
    await page.getByLabel('Tìm tòa nhà', { exact: true }).fill('B1');
    await expect(page).toHaveURL(/structureBuildingQ=B1/);
    await expect(page).toHaveURL(/roomQ=P0/);
    await page
      .getByRole('button', { name: 'B1 · Tòa nhà A', exact: true })
      .click();
    await expect(page).toHaveURL(new RegExp(`structureBuildingId=${B}`));
    await expect(page.getByLabel('Tìm tòa nhà', { exact: true })).toHaveValue(
      'B1',
    );
    await chooseStructureFloor(page, 'F1 · Tầng 1');
    await expect(
      page.getByRole('link', {
        name: 'Phòng F0 · Tòa nhà A · Tầng 1',
        exact: true,
      }),
    ).toBeVisible();
    await overflow(page);
    await page.screenshot({
      path: info.outputPath(`structure-workspace-${width}.png`),
      fullPage: true,
    });
    await page.getByRole('tab', { name: 'Tất cả phòng', exact: true }).click();
    await expect(page.getByLabel('Tìm mã phòng', { exact: true })).toHaveValue(
      'P0',
    );
    await page.getByRole('combobox', { name: 'Tòa nhà', exact: true }).click();
    await page
      .getByRole('option', { name: 'B1 · Tòa nhà A', exact: true })
      .click();
    await page.getByRole('button', { name: /^Bỏ Mã phòng:/ }).click();
    const rooms = page.getByRole('region', {
      name: 'Phòng trong khu trọ',
      exact: true,
    });
    await expect(
      rooms.getByRole('link', { name: 'B0 · Standard', exact: true }),
    ).toBeVisible();
    await expect(
      rooms.getByRole('link', { name: 'F0 · Standard', exact: true }),
    ).toBeVisible();
    await expect(
      rooms.getByRole('link', { name: 'P0 · Standard', exact: true }),
    ).toHaveCount(0);
    await expect(
      rooms.getByRole('combobox', { name: 'Tòa nhà', exact: true }),
    ).toContainText('Tòa nhà A');
    await page.getByRole('tab', { name: 'Theo cấu trúc', exact: true }).click();
    await page
      .getByRole('link', { name: 'Chi tiết tầng F1', exact: true })
      .click();
    await expect(
      page.getByRole('heading', { name: 'F1 · Tầng 1', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('region', { name: 'Phòng trên tầng', exact: true }),
    ).toHaveCount(0);
    await page.getByRole('link', { name: 'Xem phòng', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`roomFloorId=${F}`));
    const floorRooms = page.getByRole('region', {
      name: 'Phòng trong khu trọ',
      exact: true,
    });
    await expect(
      floorRooms.getByRole('link', { name: 'F0 · Standard', exact: true }),
    ).toBeVisible();
    await expect(
      floorRooms.getByRole('link', { name: 'B0 · Standard', exact: true }),
    ).toHaveCount(0);
    await expect(
      floorRooms.getByRole('combobox', { name: 'Tầng', exact: true }),
    ).toContainText('Tầng 1');
    await expect(
      floorRooms.getByText('1 phòng phù hợp', { exact: true }),
    ).toBeVisible();
    await overflow(page);
    await floorRooms
      .getByRole('button', { name: 'Tạo phòng', exact: true })
      .click();
    const dialog = page.getByRole('dialog', { name: 'Tạo phòng', exact: true });
    await expect(
      dialog.getByRole('combobox', { name: 'Tòa nhà', exact: true }),
    ).toContainText('Tòa nhà A');
    await expect(
      dialog.getByRole('combobox', { name: 'Tầng', exact: true }),
    ).toContainText('Tầng 1');
    await dialog
      .getByLabel('Loại phòng', { exact: true })
      .fill('Discarded draft');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(
      floorRooms.getByRole('button', { name: 'Tạo phòng', exact: true }),
    ).toBeFocused();
    await floorRooms
      .getByRole('button', { name: 'Tạo phòng', exact: true })
      .click();
    await expect(dialog.getByLabel('Loại phòng', { exact: true })).toHaveValue(
      '',
    );
    await dialog.getByRole('combobox', { name: 'Tầng', exact: true }).focus();
    await page.keyboard.press('ArrowDown');
    await expect(
      page.getByRole('option', { name: 'Chọn tầng', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('combobox', { name: 'Tìm tầng', exact: true }),
    ).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Mã phòng', { exact: true }).fill('NEW');
    await dialog.getByLabel('Loại phòng', { exact: true }).fill('Standard');
    await dialog
      .getByLabel('Giá thuê hiện tại (VND)', { exact: true })
      .fill('9223372036854775807');
    await dialog.getByLabel('Sức chứa', { exact: true }).fill('2');
    await overflow(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: info.outputPath(`floor-room-create-${width}.png`),
      fullPage: true,
    });
    await dialog
      .getByRole('button', { name: 'Tạo phòng', exact: true })
      .click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(new RegExp(`roomFloorId=${F}`));
    await expect(
      page.getByRole('link', { name: 'Xem phòng vừa tạo', exact: true }),
    ).toHaveCount(0);
    const workspaceBeforeDetail = page.url();
    await page
      .getByRole('link', { name: 'NEW · Standard', exact: true })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Phòng NEW', exact: true }),
    ).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(workspaceBeforeDetail);
    await expect(
      page.getByRole('link', { name: 'NEW · Standard', exact: true }),
    ).toBeVisible();
    await overflow(page);
  });
}
