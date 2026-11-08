import { expect, test } from './mock-test';
import {
  prepareRoomWorkspace,
  expectNoRoomOverflow,
  roomBuildingId,
  roomFloorId,
} from './room-phase3-fixtures';

// Only the widest layout fits every filter on one row.
const expectFiltersOnOneRow = (
  boxes: ({ y: number } | null)[],
  width: number,
) => {
  if (width !== 1440) return;
  for (const box of boxes) expect(box!.y).toBeCloseTo(boxes[0]!.y, 0);
};

for (const width of [375, 768, 1440]) {
  test(`full-width dropdown filters, chips and history at ${width}px`, async ({
    page,
  }, info) => {
    const requests: URL[] = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (/\/buildings(?:\/[^/]+\/floors)?$/.test(url.pathname))
        requests.push(url);
    });
    await prepareRoomWorkspace(page, width, true);
    expect(requests).toHaveLength(0);
    await expect(
      page.getByRole('checkbox', { name: 'Chỉ phòng độc lập', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('navigation', { name: 'Vị trí phòng', exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole('button', {
        name: /^(Chọn vị trí|Ẩn vị trí|Xóa vị trí)$/,
      }),
    ).toHaveCount(0);
    await expect(page.getByText('Bộ lọc thêm', { exact: true })).toHaveCount(0);
    await expect(
      page.getByRole('checkbox', {
        name: 'Chỉ phòng sẵn sàng cho thuê',
        exact: true,
      }),
    ).toHaveCount(0);
    await expect(page.getByLabel('Loại phòng', { exact: true })).toBeVisible();
    const building = page.getByRole('combobox', {
      name: 'Tòa nhà',
      exact: true,
    });
    const floor = page.getByRole('combobox', { name: 'Tầng', exact: true });
    await building.click();
    await page
      .getByRole('option', { name: 'B1 · Tòa nhà A', exact: true })
      .click();
    await floor.click();
    await page
      .getByRole('option', { name: 'F1 · Tầng 1', exact: true })
      .click();
    await expect(page).toHaveURL(new RegExp(`roomFloorId=${roomFloorId}`));
    await expect(
      page.getByText('1 phòng phù hợp', { exact: true }),
    ).toBeVisible();
    await expect(page.getByText('1 bản ghi', { exact: true })).toHaveCount(0);
    await page.getByLabel('Tìm mã phòng', { exact: true }).fill('PREVIEW');
    await expect(page).toHaveURL(/roomQ=PREVIEW/);
    const chips = page.getByRole('group', {
      name: 'Tiêu chí phòng đã áp dụng',
      exact: true,
    });
    await expect(chips.getByRole('button', { name: /^Bỏ/ })).toHaveCount(4);
    await expect(
      chips.getByRole('button', { name: 'Xóa tất cả', exact: true }),
    ).toBeVisible();
    const sizes = await chips.locator('button').evaluateAll((nodes) =>
      nodes.map((node) => ({
        width: node.getBoundingClientRect().width,
        parent: node.parentElement!.getBoundingClientRect().width,
      })),
    );
    expect(sizes.every((size) => size.width < size.parent)).toBe(true);
    const boxes = await Promise.all(
      [
        page.getByLabel('Tìm mã phòng', { exact: true }),
        page.getByRole('combobox', { name: 'Trạng thái phòng', exact: true }),
        building,
        floor,
        page.getByLabel('Loại phòng', { exact: true }),
      ].map((node) => node.boundingBox()),
    );
    expectFiltersOnOneRow(boxes, width);
    await expectNoRoomOverflow(page);
    await page.screenshot({
      path: info.outputPath(`rooms-fullwidth-${width}.png`),
      fullPage: true,
    });
    await page.getByLabel('Loại phòng', { exact: true }).fill('Standard');
    await expect(page).toHaveURL(/roomTypeLabel=Standard/);
    await chips
      .getByRole('button', { name: 'Bỏ Loại: Standard', exact: true })
      .click();
    await expect(page).not.toHaveURL(/roomTypeLabel=/);
    await building.click();
    await page.getByRole('button', { name: 'Tải thêm', exact: true }).click();
    await expect(
      page.getByRole('option', { name: 'LOC099 · Location 99', exact: true }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Tải thêm', exact: true }).click();
    await page
      .getByRole('option', { name: 'LOC120 · Location 120', exact: true })
      .click();
    await expect(page).not.toHaveURL(/roomFloorId=/);
    await page.goBack();
    await expect(floor).toContainText('Tầng 1');
    await page.goForward();
    await expect(building).toContainText('Location 120');
    await page
      .getByRole('checkbox', { name: 'Chỉ phòng độc lập', exact: true })
      .click();
    await expect(
      page.getByRole('checkbox', { name: 'Chỉ phòng độc lập', exact: true }),
    ).toBeChecked();
    await expect(page).toHaveURL(/roomIndependentOnly=true/);
    await expect(page).not.toHaveURL(/roomBuildingId=|roomFloorId=/);
    await building.click();
    await page
      .getByRole('option', { name: 'B1 · Tòa nhà A', exact: true })
      .click();
    await expect(page).toHaveURL(
      new RegExp(`roomBuildingId=${roomBuildingId}`),
    );
    await expect(page).not.toHaveURL(/roomIndependentOnly=/);
    await chips
      .getByRole('button', { name: 'Xóa tất cả', exact: true })
      .click();
    await expect(chips).toHaveCount(0);
    await expect(page).not.toHaveURL(/roomQ=|roomBuildingId=|roomFloorId=/);
    await expect(
      page.getByLabel('Tìm mã phòng', { exact: true }),
    ).toBeFocused();
    expect(
      requests.every((url) => url.searchParams.get('pageSize') === '50'),
    ).toBe(true);
    await expectNoRoomOverflow(page);
  });
}
