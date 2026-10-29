import { expect, test, type Page } from './mock-test';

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
        fixtures.mockRooms.push(
          ...[
            { code: 'P0', buildingId: null, floorId: null },
            { code: 'B0', buildingId: b, floorId: null },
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
    await page.screenshot({
      path: info.outputPath(`property-rooms-${width}.png`),
      fullPage: true,
    });
    await page.getByLabel('Tìm mã phòng', { exact: true }).fill('P0');
    await expect(page).toHaveURL(/roomQ=P0/);
    await page.getByRole('tab', { name: 'Theo cấu trúc', exact: true }).click();
    await expect(page).toHaveURL(/tab=structure/);
    await page.getByLabel('Tìm tòa nhà', { exact: true }).fill('B1');
    await expect(page).toHaveURL(/q=B1/);
    await expect(page).toHaveURL(/roomQ=P0/);
    await page
      .getByRole('link', { name: 'B1 · Tòa nhà A', exact: true })
      .click();
    const rooms = page.getByRole('region', {
      name: 'Phòng trong tòa nhà',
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
    ).toHaveCount(0);
    await page.goBack();
    await expect(
      page.getByRole('tab', { name: 'Theo cấu trúc', exact: true }),
    ).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('tab', { name: 'Tất cả phòng', exact: true }).click();
    await expect(page.getByLabel('Tìm mã phòng', { exact: true })).toHaveValue(
      'P0',
    );
    await expect(
      page.getByRole('link', { name: 'P0 · Standard', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'B0 · Standard', exact: true }),
    ).toHaveCount(0);
    await page.getByRole('tab', { name: 'Theo cấu trúc', exact: true }).click();
    await expect(page.getByLabel('Tìm tòa nhà', { exact: true })).toHaveValue(
      'B1',
    );
    await page
      .getByRole('link', { name: 'B1 · Tòa nhà A', exact: true })
      .click();
    await page.getByRole('link', { name: 'F1 · Tầng 1', exact: true }).click();
    const floorRooms = page.getByRole('region', {
      name: 'Phòng trên tầng',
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
    ).toHaveCount(0);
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
      page.getByRole('option', { name: 'Không chọn', exact: true }),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Mã phòng', { exact: true }).fill('NEW');
    await dialog.getByLabel('Loại phòng', { exact: true }).fill('Standard');
    await dialog
      .getByLabel('Giá thuê hiện tại (VND)', { exact: true })
      .fill('9223372036854775807');
    await dialog.getByLabel('Sức chứa', { exact: true }).fill('2');
    await overflow(page);
    await page.screenshot({
      path: info.outputPath(`floor-room-create-${width}.png`),
      fullPage: true,
    });
    await dialog
      .getByRole('button', { name: 'Tạo phòng', exact: true })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Phòng NEW', exact: true }),
    ).toBeVisible();
    const back = page.getByRole('link', {
      name: 'Quay lại danh sách',
      exact: true,
    });
    if (await back.isVisible()) await back.click();
    else {
      await page
        .getByRole('button', { name: 'Thêm thao tác trang', exact: true })
        .click();
      await page
        .getByRole('menuitem', { name: 'Quay lại danh sách', exact: true })
        .click();
    }
    await expect(
      page
        .getByRole('region', { name: 'Phòng trên tầng', exact: true })
        .getByRole('link', { name: 'NEW · Standard', exact: true }),
    ).toBeVisible();
    await overflow(page);
  });
}
