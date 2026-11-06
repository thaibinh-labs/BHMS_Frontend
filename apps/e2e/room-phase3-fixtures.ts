import { expect, type Page } from './mock-test';

export const roomPropertyId = '10000000-0000-4000-8000-000000000001';
export const roomBuildingId = '30000000-0000-4000-8000-000000000001';
export const roomFloorId = '40000000-0000-4000-8000-000000000001';
export const previewRoomId = '50000000-0000-4000-8000-000000000001';

export const prepareRoomWorkspace = async (
  page: Page,
  width: number,
  manyLocations = false,
) => {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(
    `/app/properties/${roomPropertyId}?propertyId=${roomPropertyId}`,
  );
  await page.getByLabel('Email', { exact: true }).fill('owner@local');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Tạo phòng', exact: true }),
  ).toBeVisible();
  await page.evaluate(
    async ({ p, b, f, r, many }) => {
      const source = '/src/testing/mocks/access-fixtures.ts';
      const fixtures = await import(source);
      fixtures.mockFloors.push({
        id: f,
        propertyId: p,
        buildingId: b,
        code: 'F1',
        name: 'Tầng 1',
        status: 'active',
        version: 1,
        displayOrder: 1,
      });
      fixtures.mockRooms.push({
        id: r,
        propertyId: p,
        buildingId: b,
        floorId: f,
        code: 'PREVIEW',
        typeLabel: 'Standard',
        area: '25.5',
        currentRentalAmount: '9223372036854775807',
        capacity: 2,
        status: 'available',
        version: 1,
      });

      if (many) {
        const base = fixtures.mockBuildings[0];
        fixtures.mockBuildings.push(
          ...Array.from({ length: 120 }, (_, index) => ({
            ...base,
            id: `30000000-0000-4000-8000-${String(index + 100).padStart(12, '0')}`,
            code: `LOC${String(index + 1).padStart(3, '0')}`,
            name: `Location ${index + 1}`,
          })),
        );
      }
    },
    {
      p: roomPropertyId,
      b: roomBuildingId,
      f: roomFloorId,
      r: previewRoomId,
      many: manyLocations,
    },
  );
  await page
    .getByRole('combobox', { name: 'Trạng thái phòng', exact: true })
    .click();
  await page
    .getByRole('option', { name: 'Sẵn sàng cho thuê', exact: true })
    .click();
  await expect(
    page.getByText('1 phòng phù hợp', { exact: true }),
  ).toBeVisible();
};

export const expectNoRoomOverflow = async (page: Page) => {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBe(true);
};
