import type { TestInfo } from '@playwright/test';

import { expect, test, type Page } from './mock-test';

const propertyId = '10000000-0000-4000-8000-000000000001';

const crumbsOf = (page: Page) =>
  page.getByRole('navigation', { name: 'Đường dẫn trang' });

// Desktop shows the Information and Overview cards side by side at equal height.
const checkBalancedInformation = async (page: Page) => {
  await page.getByRole('tab', { name: 'Thông tin', exact: true }).click();
  const information = await page
    .getByRole('region', { name: 'Thông tin khu trọ', exact: true })
    .locator('..')
    .boundingBox();
  const overview = await page
    .getByRole('region', { name: 'Tổng quan', exact: true })
    .locator('..')
    .boundingBox();
  expect(information).not.toBeNull();
  expect(overview).not.toBeNull();
  expect(Math.abs(information!.height - overview!.height)).toBeLessThanOrEqual(
    1,
  );
  await page.getByRole('tab', { name: 'Theo cấu trúc', exact: true }).click();
};

const checkHomeCrumb = async (page: Page) => {
  await expect(
    crumbsOf(page).getByRole('link', { name: 'Trang chủ' }),
  ).toBeVisible();
};

// Mobile collapses earlier levels of a long breadcrumb behind a button.
const checkLongBreadcrumb = async (page: Page, testInfo: TestInfo) => {
  const switcher = page.getByRole('button', { name: /Phạm vi khu trọ:/ });
  const crumbs = crumbsOf(page);
  await page.setViewportSize({ width: 375, height: 600 });
  await switcher.click();
  await page.getByRole('dialog').getByRole('button', { name: /B ·/ }).click();
  const longName =
    'Khu trọ với tên dài để kiểm tra giao diện và lựa chọn phạm vi hoạt động';
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    `B · ${longName}`,
  );
  await expect(crumbs.locator('[aria-current="page"]')).toHaveText(longName);
  await expect(
    crumbs.getByRole('button', { name: 'Hiển thị các cấp trước' }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath('long-breadcrumb-mobile.png'),
    fullPage: true,
  });
};

const skip = async () => {};

const layouts = {
  375: {
    balancedInformation: skip,
    homeCrumb: skip,
    longBreadcrumb: checkLongBreadcrumb,
  },
  768: { balancedInformation: skip, homeCrumb: skip, longBreadcrumb: skip },
  1440: {
    balancedInformation: checkBalancedInformation,
    homeCrumb: checkHomeCrumb,
    longBreadcrumb: skip,
  },
};

for (const width of [375, 768, 1440] as const) {
  const layout = layouts[width];

  test(`Properties controls, breadcrumbs and nonmodal actions at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 600 });
    await page.goto(`/app/properties/${propertyId}`);
    await page.getByLabel('Email', { exact: true }).fill('owner@local');
    await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await page.getByRole('tab', { name: 'Theo cấu trúc', exact: true }).click();
    const edit = page.getByRole('button', {
      name: 'Chỉnh sửa khu trọ',
      exact: true,
    });
    await expect(edit).toContainText('Sửa');
    await expect(edit.locator('svg')).toHaveCount(1);
    const tableAction = page.getByRole('link', {
      name: 'Chi tiết tòa nhà B1',
      exact: true,
    });
    const buildingPrimary = page.getByRole('button', {
      name: 'B1 · Tòa nhà A',
      exact: true,
    });
    await expect(buildingPrimary).toHaveAttribute('aria-expanded', 'false');
    await buildingPrimary.focus();
    await page.keyboard.press('Enter');
    await expect(buildingPrimary).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Enter');
    await expect(buildingPrimary).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('Tab');
    await expect(tableAction).toBeFocused();
    await expect(tableAction).toHaveText('Chi tiết');
    const actionBox = await tableAction.boundingBox();
    expect(actionBox!.height).toBeGreaterThanOrEqual(44);

    const status = page.getByRole('combobox', {
      name: 'Trạng thái',
      exact: true,
    });
    await status.click();
    await page
      .getByRole('option', { name: 'Ngưng hoạt động', exact: true })
      .click();
    await expect(
      page.getByText('Không tìm thấy tòa nhà.', { exact: true }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Xóa bộ lọc' }).click();
    await expect(tableAction).toBeVisible();

    await layout.balancedInformation(page);

    const overflow = page.getByRole('button', { name: 'Thêm thao tác trang' });
    await overflow.scrollIntoViewIfNeeded();
    const before = await overflow.boundingBox();
    await overflow.click();
    await expect(page.getByRole('menu')).toBeVisible();
    await expect(page.locator('body')).not.toHaveAttribute(
      'data-scroll-locked',
    );
    const after = await overflow.boundingBox();
    expect(Math.abs(before!.x - after!.x)).toBeLessThanOrEqual(1);
    const deactivate = page.getByRole('menuitem', {
      name: 'Ngưng hoạt động khu trọ',
      exact: true,
    });
    await expect(deactivate.locator('svg')).toHaveCount(1);
    await expect(deactivate).toHaveClass(/text-destructive-text/);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect(overflow).toBeFocused();
    await overflow.click();
    await expect(page.getByRole('menu')).toBeVisible();
    const initialScroll = await page.evaluate(() => window.scrollY);
    await page.mouse.move(width - 12, 550);
    await page.mouse.wheel(0, 350);
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(initialScroll);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toHaveCount(0);

    // A phone opens a bottom sheet; wider screens keep the dropdown.
    const phone = width < 640;
    await page
      .getByRole(phone ? 'button' : 'combobox', { name: /Phạm vi khu trọ:/ })
      .click();
    const list = page.getByRole(phone ? 'dialog' : 'listbox');
    await expect(
      list.getByRole(phone ? 'button' : 'option', { name: /B ·/ }),
    ).toBeVisible();
    const listBox = await list.boundingBox();
    expect(listBox!.width).toBeLessThanOrEqual(width);
    await expect(
      page.getByRole('searchbox', { name: 'Tìm khu trọ', exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: /^(Trước|Sau)$/ }),
    ).toHaveCount(0);
    await page.keyboard.press('Escape');

    await tableAction.press('Enter');
    await expect(
      page.getByRole('heading', { level: 1, name: 'B1 · Tòa nhà A' }),
    ).toBeVisible();
    const crumbs = page.getByRole('navigation', { name: 'Đường dẫn trang' });

    await layout.homeCrumb(page);

    await page.setViewportSize({ width: 375, height: 600 });
    const earlier = crumbs.getByRole('button', {
      name: 'Hiển thị các cấp trước',
    });
    await expect(earlier).toBeVisible();
    await expect(crumbs.getByRole('link', { name: 'Trang chủ' })).toHaveCount(
      0,
    );
    await expect(crumbs.locator('[aria-current="page"]')).toHaveText(
      'Tòa nhà A',
    );
    await earlier.click();
    await expect(
      page.getByRole('menuitem', { name: 'Trang chủ', exact: true }),
    ).toHaveAttribute('href', '/app');
    await expect(
      page.getByRole('menuitem', { name: 'Khu trọ và phòng', exact: true }),
    ).toHaveAttribute('href', '/app/properties');
    await expect(page.getByRole('menu')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(earlier).toBeFocused();
    await page.screenshot({
      path: testInfo.outputPath(`breadcrumb-mobile-${width}.png`),
      fullPage: true,
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(crumbs.getByRole('link', { name: 'Trang chủ' })).toBeVisible();
    await expect(earlier).toHaveCount(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
    await page.screenshot({
      path: testInfo.outputPath(`properties-ui-${width}.png`),
      fullPage: true,
    });
    await crumbs
      .getByRole('link', { name: 'Khu trọ và phòng', exact: true })
      .click();
    const propertyAction = page.getByRole('link', {
      name: 'Xem chi tiết khu trọ A · Khu trọ An Bình',
      exact: true,
    });
    const propertyPrimary = page.getByRole('link', {
      name: 'A · Khu trọ An Bình',
      exact: true,
    });
    await expect(propertyPrimary).toHaveAttribute(
      'href',
      (await propertyAction.getAttribute('href'))!,
    );
    await expect(propertyAction).toHaveText('');
    await expect(propertyAction.locator('svg')).toHaveCount(1);
    await propertyAction.focus();
    await expect(
      page.getByRole('tooltip', { name: 'Xem chi tiết' }),
    ).toBeVisible();
    await propertyPrimary.press('Enter');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'A · Khu trọ An Bình',
    );

    await layout.longBreadcrumb(page, testInfo);
  });
}
