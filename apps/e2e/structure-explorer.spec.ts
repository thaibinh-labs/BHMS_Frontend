import type { Locator } from '@playwright/test';

import { expect, test } from './mock-test';
import {
  prepareRoomWorkspace,
  roomPropertyId as P,
  roomBuildingId as B,
  roomFloorId as F,
} from './room-phase3-fixtures';
import { chooseStructureFloor } from './structure-test-helpers';

const B2 = '30000000-0000-4000-8000-000000000002';
const F2 = '40000000-0000-4000-8000-000000000002';

for (const width of [375, 768, 1440]) {
  test(`multiple Buildings retain independent Floors, pagination and detail return at ${width}px`, async ({
    page,
  }, info) => {
    await prepareRoomWorkspace(page, width);
    const f3 = '40000000-0000-4000-8000-000000000003';
    await page.evaluate(
      async ({ b2, f2, f3 }) => {
        const source = '/src/testing/mocks/access-fixtures.ts';
        const fixtures = await import(source);
        fixtures.mockBuildings.push({
          ...fixtures.mockBuildings[0],
          id: b2,
          code: 'B2',
          name: 'Second Building',
        });
        fixtures.mockFloors.push(
          {
            ...fixtures.mockFloors[0],
            id: f2,
            code: 'F2',
            name: 'Second Floor',
            displayOrder: 2,
          },
          {
            ...fixtures.mockFloors[0],
            id: f3,
            buildingId: b2,
            code: 'OTHER',
            name: 'Other Floor',
          },
        );
        fixtures.mockRooms.push({
          ...fixtures.mockRooms[0],
          id: '65000000-0000-4000-8000-000000000000',
          code: 'SECOND',
          floorId: f2,
        });
        for (let index = 1; index <= 21; index++)
          fixtures.mockRooms.push({
            ...fixtures.mockRooms[0],
            id: `65000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
            code: `OTHER${String(index).padStart(2, '0')}`,
            buildingId: b2,
            floorId: f3,
          });
      },
      { b2: B2, f2: F2, f3 },
    );
    const queries: URL[] = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.pathname.startsWith(`/api/v1/properties/${P}`)) queries.push(url);
    });
    await page.getByRole('tab', { name: 'Theo cấu trúc', exact: true }).click();
    const firstToggle = page.getByRole('button', {
      name: 'B1 · Tòa nhà A',
      exact: true,
    });
    const secondToggle = page.getByRole('button', {
      name: 'B2 · Second Building',
      exact: true,
    });
    await firstToggle.click();
    const first = page.getByRole('region', {
      name: 'B1 · Tòa nhà A',
      exact: true,
    });
    await expect(
      first.getByRole('tab', { name: 'F1 · Tầng 1', exact: true }),
    ).toHaveAttribute('aria-selected', 'true');
    await expect(
      first.getByRole('link', { name: /Phòng PREVIEW/ }),
    ).toBeVisible();
    expect(queries.some((url) => url.pathname.includes(`${B2}/floors`))).toBe(
      false,
    );
    await first
      .getByRole('tab', { name: 'F2 · Second Floor', exact: true })
      .click();
    await expect(
      first.getByRole('link', { name: /Phòng SECOND/ }),
    ).toBeVisible();
    await secondToggle.click();
    const second = page.getByRole('region', {
      name: 'B2 · Second Building',
      exact: true,
    });
    await expect(
      second.getByRole('tab', { name: 'OTHER · Other Floor', exact: true }),
    ).toHaveAttribute('aria-selected', 'true');
    await expect(firstToggle).toHaveAttribute('aria-expanded', 'true');
    await expect(secondToggle).toHaveAttribute('aria-expanded', 'true');
    await expect(
      second.getByRole('link', { name: /Phòng OTHER01/ }),
    ).toBeVisible();
    await expect(
      second.getByRole('link', { name: /Phòng OTHER21/ }),
    ).toHaveCount(0);
    await second
      .getByRole('button', { name: 'Xem thêm phòng trên tầng', exact: true })
      .click();
    const tile = second.getByRole('link', { name: /Phòng OTHER21/ });
    await expect(tile).toBeVisible();
    await expect(
      first.getByRole('tab', { name: 'F2 · Second Floor', exact: true }),
    ).toHaveAttribute('aria-selected', 'true');
    await firstToggle.click();
    await expect(first).toBeHidden();
    await expect(tile).toBeVisible();
    await firstToggle.click();
    await expect(
      first.getByRole('link', { name: /Phòng SECOND/ }),
    ).toBeVisible();
    const before = page.url();
    const floorDetail = first.getByRole('link', {
      name: 'Chi tiết tầng F2',
      exact: true,
    });
    await floorDetail.focus();
    await page.keyboard.press('Enter');
    await expect(
      page.getByRole('heading', { name: 'F2 · Second Floor', exact: true }),
    ).toBeVisible();
    const back = page.getByRole('link', {
      name: 'Quay lại danh sách',
      exact: true,
    });
    const workspaceUrl = new URL(before);
    await expect(back).toHaveAttribute(
      'href',
      workspaceUrl.pathname + workspaceUrl.search,
    );
    await back.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(before);
    await expect(floorDetail).toBeFocused();
    await tile.focus();
    await page.keyboard.press('Enter');
    await expect(
      page.getByRole('heading', { name: 'Phòng OTHER21', exact: true }),
    ).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(before);
    await expect(tile).toBeFocused();
    await expect(
      first.getByRole('tab', { name: 'F2 · Second Floor', exact: true }),
    ).toHaveAttribute('aria-selected', 'true');
    await expect(
      second.getByRole('tab', { name: 'OTHER · Other Floor', exact: true }),
    ).toHaveAttribute('aria-selected', 'true');
    await expect(
      page.getByRole('combobox', { name: 'Trạng thái', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /^Lọc trạng thái tòa nhà/ }),
    ).toHaveCount(0);
    expect(
      queries
        .filter(
          (url) =>
            url.pathname.endsWith('/rooms') && url.searchParams.has('floorId'),
        )
        .every((url) => url.searchParams.get('pageSize') === '20'),
    ).toBe(true);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: info.outputPath(`multiple-buildings-${width}.png`),
      fullPage: true,
    });
  });
}

for (const width of [375, 768, 1440]) {
  test(`Structure lazy browsing, independent pagination, detail return and contextual create at ${width}px`, async ({
    page,
  }, info) => {
    test.setTimeout(90000);
    await prepareRoomWorkspace(page, width);
    await page.evaluate(
      async ({ p, b, f, b2, f2 }) => {
        const source = '/src/testing/mocks/access-fixtures.ts';
        const fixtures = await import(source);
        fixtures.mockBuildings.push({
          ...fixtures.mockBuildings[0],
          id: b2,
          code: 'B2',
          name: 'Tòa nhà B',
        });
        fixtures.mockFloors.push({
          ...fixtures.mockFloors[0],
          id: f2,
          code: 'F2',
          name: 'Tầng 2',
        });
        for (let index = 1; index <= 30; index++)
          fixtures.mockRooms.push({
            ...fixtures.mockRooms[0],
            id: `60000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
            code: `I${String(index).padStart(3, '0')}`,
            propertyId: p,
            buildingId: null,
            floorId: null,
          });
        for (let index = 1; index <= 25; index++)
          fixtures.mockRooms.push({
            ...fixtures.mockRooms[0],
            id: `70000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
            code: `F${String(index).padStart(3, '0')}`,
            propertyId: p,
            buildingId: b,
            floorId: f,
          });
      },
      { p: P, b: B, f: F, b2: B2, f2: F2 },
    );
    const queries: URL[] = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.pathname.startsWith(`/api/v1/properties/${P}`)) queries.push(url);
    });
    await page.getByRole('tab', { name: 'Theo cấu trúc', exact: true }).click();
    const explorer = page.getByRole('tabpanel', {
      name: 'Theo cấu trúc',
      exact: true,
    });
    const independent = explorer.getByRole('region', {
      name: 'Phòng độc lập',
      exact: true,
    });
    await expect(
      independent.getByRole('link', {
        name: 'Phòng I001 · Phòng độc lập',
        exact: true,
      }),
    ).toBeVisible();
    expect(queries.filter((url) => /\/floors/.test(url.pathname))).toHaveLength(
      0,
    );
    expect(
      queries.some(
        (url) =>
          url.searchParams.get('independentOnly') === 'true' &&
          !url.searchParams.has('buildingId'),
      ),
    ).toBe(true);
    await independent
      .getByRole('button', { name: 'Xem thêm phòng độc lập', exact: true })
      .click();
    await expect(
      independent.getByRole('link', {
        name: 'Phòng I021 · Phòng độc lập',
        exact: true,
      }),
    ).toBeVisible();
    await explorer
      .getByRole('button', { name: 'B1 · Tòa nhà A', exact: true })
      .click();
    await chooseStructureFloor(page, 'F1 · Tầng 1');
    const floor = explorer.getByRole('region', {
      name: 'Phòng trên tầng',
      exact: true,
    });
    await expect(
      floor.getByRole('link', {
        name: 'Phòng F001 · Tòa nhà A · Tầng 1',
        exact: true,
      }),
    ).toBeVisible();
    await floor
      .getByRole('button', { name: 'Xem thêm phòng trên tầng', exact: true })
      .click();
    const tile = floor.getByRole('link', {
      name: 'Phòng F021 · Tòa nhà A · Tầng 1',
      exact: true,
    });
    await expect(tile).toBeVisible();
    await expect(
      independent.getByRole('link', {
        name: 'Phòng I021 · Phòng độc lập',
        exact: true,
      }),
    ).toBeVisible();
    const before = page.url();
    await tile.focus();
    const scroll = await page.evaluate(() => window.scrollY);
    await page.keyboard.press('Enter');
    await expect(
      page.getByRole('heading', { name: 'Phòng F021', exact: true }),
    ).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(before);
    await expect(tile).toBeFocused();
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeCloseTo(scroll, 0);
    await expect(explorer.getByRole('table')).toHaveCount(0);
    await expect(
      explorer.getByRole('button', {
        name: /Chỉnh sửa|Ngưng hoạt động|Xem nhanh/,
      }),
    ).toHaveCount(0);
    await expect(explorer.getByText('Giá thuê')).toHaveCount(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
    await page.screenshot({
      path: info.outputPath(`structure-explorer-${width}.png`),
      fullPage: true,
    });
    await chooseStructureFloor(page, 'F2 · Tầng 2');
    await expect(page).not.toHaveURL(/structureRoomPage=/);
    await expect(page).toHaveURL(/tab=structure/);
    await explorer
      .getByRole('button', { name: 'B2 · Tòa nhà B', exact: true })
      .click();
    await expect(page).not.toHaveURL(/structureFloorId=/);
    await expect(
      explorer.getByRole('region', { name: 'Phòng trên tầng' }),
    ).toHaveCount(1);
    await independent
      .getByRole('button', { name: 'Thêm phòng độc lập', exact: true })
      .click();
    const dialog = page.getByRole('dialog', { name: 'Tạo phòng', exact: true });
    await expect(
      dialog.getByRole('radio', { name: /Phòng độc lập/ }),
    ).toBeChecked();
    await expect(
      dialog.getByRole('combobox', { name: 'Tòa nhà', exact: true }),
    ).toHaveCount(0);
    await dialog.getByLabel('Mã phòng', { exact: true }).fill('NEWI');
    await dialog.getByLabel('Loại phòng', { exact: true }).fill('Standard');
    await dialog
      .getByLabel('Giá thuê hiện tại (VND)', { exact: true })
      .fill('9223372036854775807');
    await dialog.getByLabel('Sức chứa', { exact: true }).fill('2');
    const createUrl = page.url();
    await dialog
      .getByRole('button', { name: 'Tạo phòng', exact: true })
      .click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(createUrl);
    await expect(
      independent.getByRole('button', {
        name: 'Thêm phòng độc lập',
        exact: true,
      }),
    ).toBeFocused();
    await expect(
      explorer.getByRole('link', {
        name: 'Chi tiết phòng vừa tạo NEWI',
        exact: true,
      }),
    ).toHaveCount(0);
  });
}

// Mobile stacks Room code and type; wider layouts put them side by side.
const expectRoomFieldLayout = (codeY: number, typeY: number, width: number) => {
  if (width === 375) expect(typeY).toBeGreaterThan(codeY);
  else expect(typeY).toBeCloseTo(codeY, 0);
};

const expectWideRoomDialog = async (dialog: Locator, width: number) => {
  if (width !== 1440) return;
  expect((await dialog.boundingBox())!.width).toBeGreaterThan(768);
};

for (const width of [375, 768, 1440]) {
  test(`Room creation layout, validation and scrolling at ${width}px`, async ({
    page,
  }, info) => {
    await prepareRoomWorkspace(page, width);
    await page.getByRole('button', { name: 'Tạo phòng', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Tạo phòng', exact: true });
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole('button', {
        name: 'Thêm tầng cho tòa nhà này',
        exact: true,
      }),
    ).toHaveCount(0);
    await dialog.getByLabel('Mã phòng', { exact: true }).fill('DRAFT');
    await dialog
      .getByRole('button', { name: 'Tạo phòng', exact: true })
      .click();
    await expect(dialog.getByLabel('Mã phòng', { exact: true })).toHaveValue(
      'DRAFT',
    );
    await expect(
      dialog.getByLabel('Loại phòng', { exact: true }),
    ).toHaveAttribute('aria-invalid', 'true');
    const code = await dialog
      .getByLabel('Mã phòng', { exact: true })
      .boundingBox();
    const type = await dialog
      .getByLabel('Loại phòng', { exact: true })
      .boundingBox();
    expectRoomFieldLayout(code!.y, type!.y, width);
    await expectWideRoomDialog(dialog, width);
    await expect(
      dialog.getByRole('button', { name: 'Hủy', exact: true }),
    ).toBeInViewport();
    expect(
      await dialog.evaluate((node) => node.scrollWidth <= node.clientWidth),
    ).toBe(true);
    await page.screenshot({
      path: info.outputPath(`room-create-${width}.png`),
    });
    await dialog.getByRole('button', { name: 'Hủy', exact: true }).click();
  });
}

test('embedded Floor creation retains one Sheet and restores Room draft focus', async ({
  page,
}) => {
  await prepareRoomWorkspace(page, 1024);
  await page
    .getByRole('button', { name: 'Xem nhanh phòng PREVIEW', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Chỉnh sửa phòng', exact: true })
    .click();
  const editor = page.getByRole('dialog');
  await editor.getByLabel('Loại phòng', { exact: true }).fill('Kept draft');
  await page
    .getByRole('button', { name: 'Thêm tầng cho tòa nhà này', exact: true })
    .click();
  const floor = page.getByRole('dialog', { name: 'Tạo tầng', exact: true });
  await expect(floor).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await expect(floor.getByLabel('Mã tầng', { exact: true })).toBeFocused();
  await floor.getByLabel('Mã tầng', { exact: true }).fill('DISCARD');
  await floor.getByRole('button', { name: 'Hủy', exact: true }).click();
  await expect(editor.getByLabel('Loại phòng', { exact: true })).toHaveValue(
    'Kept draft',
  );
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await expect(
    editor.getByRole('combobox', { name: 'Tầng', exact: true }),
  ).toBeFocused();
});

test('progressive controls keep keyboard focus and bound large hierarchy reads at 1920px', async ({
  page,
}, info) => {
  await prepareRoomWorkspace(page, 1920);
  await page.evaluate(
    async ({ p, b }) => {
      const source = '/src/testing/mocks/access-fixtures.ts';
      const fixtures = await import(source);
      for (let index = 1; index <= 21; index++)
        fixtures.mockRooms.push({
          ...fixtures.mockRooms[0],
          id: `61000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
          code: `I${String(index).padStart(2, '0')}`,
          propertyId: p,
          buildingId: null,
          floorId: null,
        });

      for (let index = 2; index <= 25; index++) {
        fixtures.mockBuildings.push({
          ...fixtures.mockBuildings[0],
          id: `31000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
          code: `Z${index}`,
          name: `Building ${index}`,
        });
        fixtures.mockFloors.push({
          ...fixtures.mockFloors[0],
          id: `41000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
          buildingId: b,
          code: `Z${String(index).padStart(2, '0')}`,
          name: `Floor ${index}`,
        });
      }
    },
    { p: P, b: B },
  );
  await page.getByRole('tab', { name: 'Theo cấu trúc', exact: true }).click();
  const independent = page.getByRole('region', {
    name: 'Phòng độc lập',
    exact: true,
  });
  await expect(
    independent.getByRole('link', { name: /Phòng I\d/ }),
  ).toHaveCount(20);
  const before = page.url();
  const more = independent.getByRole('button', {
    name: 'Xem thêm phòng độc lập',
    exact: true,
  });
  await more.focus();
  await page.keyboard.press('Enter');
  await expect(
    independent.getByRole('link', {
      name: 'Phòng I21 · Phòng độc lập',
      exact: true,
    }),
  ).toBeFocused();
  await expect(
    independent.getByRole('link', { name: /Phòng I\d/ }),
  ).toHaveCount(21);
  await expect(page).toHaveURL(before);
  await page
    .getByRole('button', { name: 'Xem thêm tòa nhà', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Z25 · Building 25', exact: true }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'B1 · Tòa nhà A', exact: true })
    .click();
  await expect(page).toHaveURL(new RegExp(`structureFloorId=${F}`));
  await page.getByRole('combobox', { name: 'Chọn tầng', exact: true }).click();
  await expect(
    page.getByRole('option', { name: 'Z25 · Floor 25', exact: true }),
  ).toHaveCount(0);
  await page.getByRole('button', { name: 'Tải thêm', exact: true }).click();
  await page
    .getByRole('option', { name: 'Z25 · Floor 25', exact: true })
    .click();
  await expect(page).toHaveURL(
    /structureFloorId=41000000-0000-4000-8000-000000000025/,
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: info.outputPath('structure-ultrawide.png'),
    fullPage: true,
  });
});

test('legacy anchor loads one page and prepends without replacing or shifting its visible tiles', async ({
  page,
}) => {
  await prepareRoomWorkspace(page, 1440);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(async () => {
    const source = '/src/testing/mocks/access-fixtures.ts';
    const fixtures = await import(source);
    for (let index = 1; index <= 5; index++)
      fixtures.mockBuildings.push({
        ...fixtures.mockBuildings[0],
        id: `33000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
        code: `Z${index}`,
        name: `Scroll anchor context ${index}`,
      });
    for (let index = 1; index <= 41; index++)
      fixtures.mockRooms.push({
        ...fixtures.mockRooms[0],
        id: `62000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
        code: `L${String(index).padStart(2, '0')}`,
        buildingId: null,
        floorId: null,
      });
  });
  await page.evaluate(() => {
    const url = new URL(location.href);
    url.searchParams.set('tab', 'structure');
    url.searchParams.set('structureIndependentPage', '2');
    window.history.pushState(
      { ...window.history.state, idx: (window.history.state?.idx ?? 0) + 1 },
      '',
      url,
    );
    window.dispatchEvent(
      new PopStateEvent('popstate', { state: window.history.state }),
    );
  });
  const section = page.getByRole('region', {
    name: 'Phòng độc lập',
    exact: true,
  });
  const tile = section.getByRole('link', {
    name: 'Phòng L21 · Phòng độc lập',
    exact: true,
  });
  await expect(tile).toBeVisible();
  await expect(page).toHaveURL(/structureIndependentPage=2/);
  await expect(
    section.getByRole('link', {
      name: 'Phòng L01 · Phòng độc lập',
      exact: true,
    }),
  ).toHaveCount(0);
  const previous = section.getByRole('button', {
    name: 'Tải các mục trước',
    exact: true,
  });
  await previous.focus();
  const top = (await tile.boundingBox())!.y;
  await page.keyboard.press('Enter');
  await expect(
    section.getByRole('link', {
      name: 'Phòng L01 · Phòng độc lập',
      exact: true,
    }),
  ).toBeAttached();
  await expect(tile).toBeFocused();
  await expect
    .poll(async () => (await tile.boundingBox())!.y)
    .toBeCloseTo(top, 0);
});

test('final polish keeps three-field Room and Add tiles equal and Floor tabs keyboard-accessible', async ({
  page,
}, info) => {
  await prepareRoomWorkspace(page, 375);
  const code = 'LONG'.padEnd(32, 'X');
  const type = 'Phòng có gác và cửa sổ lớn '.repeat(3).trim();
  await page.evaluate(
    async ({ code, type, f2 }) => {
      const source = '/src/testing/mocks/access-fixtures.ts';
      const fixtures = await import(source);
      fixtures.mockFloors.push({
        ...fixtures.mockFloors[0],
        id: f2,
        code: 'F2',
        name: 'Tầng 2',
      });
      for (let index = 1; index <= 3; index++)
        fixtures.mockRooms.push({
          ...fixtures.mockRooms[0],
          id: `64000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
          code: index === 1 ? code : `T${index}`,
          typeLabel: index === 1 ? type : 'Studio',
          buildingId: null,
          floorId: null,
          status:
            index === 2
              ? 'occupied'
              : index === 3
                ? 'inactive'
                : 'pending_move_in',
        });
    },
    { code, type, f2: F2 },
  );
  await page.getByRole('tab', { name: 'Theo cấu trúc', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Cấu trúc khu trọ', exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole('button', { name: 'B1 · Tòa nhà A', exact: true })
    .click();
  const first = page.getByRole('tab', { name: 'F1 · Tầng 1', exact: true });
  const second = page.getByRole('tab', { name: 'F2 · Tầng 2', exact: true });
  await expect(first).toBeVisible();
  await first.focus();
  await page.keyboard.press('ArrowRight');
  await expect(second).toBeFocused();
  await expect(page).toHaveURL(new RegExp(`structureFloorId=${F}`));
  await page.keyboard.press('Enter');
  await expect(second).toHaveAttribute('aria-selected', 'true');
  await expect(page).toHaveURL(new RegExp(`structureFloorId=${F2}`));
  await first.click();
  const located = page.getByRole('region', {
    name: 'Phòng trên tầng',
    exact: true,
  });
  await expect(
    located.getByRole('link', { name: /Phòng PREVIEW/ }),
  ).toBeVisible();
  const independent = page.getByRole('region', {
    name: 'Phòng độc lập',
    exact: true,
  });
  const long = independent.getByRole('link', {
    name: `Phòng ${code} · Phòng độc lập`,
    exact: true,
  });
  await expect(long).toHaveAccessibleDescription(`${type} Chờ nhận`);
  await long.focus();
  await expect(page.getByRole('tooltip')).toHaveCount(0);
  await long.hover();
  await expect(page.getByRole('tooltip')).toHaveCount(0);
  await expect(long).not.toHaveAttribute('title');
  const boxes = await page
    .getByRole('tabpanel', { name: 'Theo cấu trúc', exact: true })
    .locator(
      '[data-structure-item], button[data-structure-focus^="create-room-"]',
    )
    .evaluateAll((nodes) =>
      nodes
        .filter((node) => node.closest('ul.grid'))
        .map((node) => ({
          width: node.getBoundingClientRect().width,
          height: node.getBoundingClientRect().height,
        })),
    );
  expect(boxes.length).toBeGreaterThanOrEqual(6);

  for (const box of boxes) {
    expect(box.width).toBeCloseTo(boxes[0].width, 0);
    expect(box.height).toBeCloseTo(boxes[0].height, 0);
  }

  const smallControls = await page
    .getByRole('tabpanel', { name: 'Theo cấu trúc', exact: true })
    .locator('a, button, summary')
    .evaluateAll((nodes) =>
      nodes
        .filter(
          (node) =>
            node.getClientRects().length > 0 &&
            parseFloat(getComputedStyle(node).fontSize) < 14,
        )
        .map((node) => node.textContent),
    );
  expect(smallControls).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.mouse.move(0, 0);
  await independent
    .getByRole('heading', { name: 'Phòng độc lập', exact: true })
    .focus();
  await expect(page.getByRole('tooltip')).toHaveCount(0);
  await page.screenshot({
    path: info.outputPath('final-polish-mobile.png'),
    fullPage: true,
  });
});

test('empty Buildings and filtered Floor misses present distinct actionable states', async ({
  page,
}, info) => {
  await prepareRoomWorkspace(page, 768);
  await page.evaluate(
    async ({ b2 }) => {
      const source = '/src/testing/mocks/access-fixtures.ts';
      const fixtures = await import(source);
      fixtures.mockBuildings.push({
        ...fixtures.mockBuildings[0],
        id: b2,
        code: 'EMPTY',
        name: 'Empty Building',
      });
    },
    { b2: B2 },
  );
  await page.getByRole('tab', { name: 'Theo cấu trúc', exact: true }).click();
  await page
    .getByRole('button', { name: 'EMPTY · Empty Building', exact: true })
    .click();
  await expect(page.getByText('Chưa có tầng.', { exact: true })).toBeVisible();
  await expect(
    page.getByRole('combobox', { name: 'Chọn tầng', exact: true }),
  ).toHaveCount(0);
  await expect(
    page.locator('summary').filter({ hasText: 'Bộ lọc tầng' }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('region', { name: 'Phòng trên tầng', exact: true }),
  ).toHaveCount(0);
  await page.getByRole('button', { name: 'Thêm tầng', exact: true }).click();
  await expect(
    page.getByRole('dialog', { name: 'Tạo tầng', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Hủy', exact: true }).click();
  await page.evaluate(
    ({ b }) => {
      const url = new URL(location.href);
      url.searchParams.set('structureBuildingId', b);
      url.searchParams.set('structureFloorQ', 'nomatch');
      history.pushState(
        { ...history.state, idx: (history.state?.idx ?? 0) + 1 },
        '',
        url,
      );
      dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
    },
    { b: B },
  );
  await expect(
    page.getByText('Không tìm thấy tầng.', { exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole('region', { name: 'B1 · Tòa nhà A', exact: true })
      .getByText('Chưa có tầng.', { exact: true }),
  ).toHaveCount(0);
  await expect(
    page
      .getByRole('region', { name: 'EMPTY · Empty Building', exact: true })
      .getByText('Chưa có tầng.', { exact: true }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Xóa bộ lọc tầng', exact: true })
    .click();
  await expect(
    page.getByRole('tab', { name: 'F1 · Tầng 1', exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: info.outputPath('final-polish-tablet.png'),
    fullPage: true,
  });
});
