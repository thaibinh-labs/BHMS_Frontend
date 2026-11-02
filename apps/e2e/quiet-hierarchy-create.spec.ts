import { expect, test } from './mock-test';
import { prepareRoomWorkspace } from './room-phase3-fixtures';

for (const width of [375, 768, 1440]) {
  test(`Structure creation stays quiet and preserves open branches at ${width}px`, async ({
    page,
  }) => {
    await prepareRoomWorkspace(page, width);
    await page.getByRole('tab', { name: 'Theo cấu trúc', exact: true }).click();
    const original = page.getByRole('button', {
      name: 'B1 · Tòa nhà A',
      exact: true,
    });
    await original.click();
    const selected = page.getByRole('tab', {
      name: 'F1 · Tầng 1',
      exact: true,
    });
    await expect(selected).toHaveAttribute('aria-selected', 'true');
    const before = page.url();
    await page
      .getByRole('button', { name: 'Thêm tòa nhà', exact: true })
      .click();
    const building = page.getByRole('dialog', {
      name: 'Tạo tòa nhà',
      exact: true,
    });
    await building.getByLabel('Mã tòa nhà', { exact: true }).fill('QUIET');
    await building
      .getByLabel('Tên tòa nhà', { exact: true })
      .fill('Quiet Building');
    await building
      .getByRole('button', { name: 'Tạo tòa nhà', exact: true })
      .click();
    await expect(building).toBeHidden();
    await expect(page).toHaveURL(before);
    await expect(original).toHaveAttribute('aria-expanded', 'true');
    await expect(selected).toHaveAttribute('aria-selected', 'true');
    await expect(
      page.getByRole('button', { name: 'QUIET · Quiet Building', exact: true }),
    ).toHaveAttribute('aria-expanded', 'false');
    await expect(
      page.getByRole('link', { name: 'Chi tiết tòa nhà QUIET', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: /Chi tiết tòa nhà vừa tạo/ }),
    ).toHaveCount(0);
    const branch = page.getByRole('region', {
      name: 'B1 · Tòa nhà A',
      exact: true,
    });
    await branch
      .getByRole('button', { name: 'Thêm tầng', exact: true })
      .click();
    const floor = page.getByRole('dialog', { name: 'Tạo tầng', exact: true });
    await floor.getByLabel('Mã tầng', { exact: true }).fill('QUIET-F');
    await floor.getByLabel('Tên tầng', { exact: true }).fill('Quiet Floor');
    await floor.getByRole('button', { name: 'Tạo tầng', exact: true }).click();
    await expect(floor).toBeHidden();
    await expect(page).toHaveURL(before);
    await expect(selected).toHaveAttribute('aria-selected', 'true');
    await expect(
      branch.getByRole('tab', { name: 'QUIET-F · Quiet Floor', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: /Chi tiết tầng vừa tạo/ }),
    ).toHaveCount(0);
    const independent = page.getByRole('region', {
      name: 'Phòng độc lập',
      exact: true,
    });
    await independent
      .getByRole('button', { name: 'Thêm phòng độc lập', exact: true })
      .click();
    const room = page.getByRole('dialog', { name: 'Tạo phòng', exact: true });
    await room.getByLabel('Mã phòng', { exact: true }).fill('QUIET-R');
    await room.getByLabel('Loại phòng', { exact: true }).fill('Studio');
    await room
      .getByLabel('Giá thuê hiện tại (VND)', { exact: true })
      .fill('100');
    await room.getByLabel('Sức chứa', { exact: true }).fill('2');
    await room.getByRole('button', { name: 'Tạo phòng', exact: true }).click();
    await expect(room).toBeHidden();
    await expect(page).toHaveURL(before);
    await expect(
      independent.getByRole('link', {
        name: 'Phòng QUIET-R · Phòng độc lập',
        exact: true,
      }),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: /vừa tạo/ })).toHaveCount(0);
    await expect(original).toHaveAttribute('aria-expanded', 'true');
  });
}
