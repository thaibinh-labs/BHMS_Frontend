import { expect, test } from '@playwright/test';

export const pageSystemChecks = (url: string) => {
  test('container measurement preserves focus and form semantics', async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: 1920, height: 900 });
    await page.goto(url);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Nguyễn An', exact: true }),
    ).toHaveCount(1);
    const related = page.getByRole('link', {
      name: 'Danh sách thành viên được phân quyền',
      exact: true,
    });
    await expect(related).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath('foundation-wide.png') });
    await related.focus();
    await page.getByTestId('foundation-container').evaluate((node) => {
      node.style.width = '320px';
    });
    await expect(related).toHaveCount(0);
    const overflow = page.getByRole('button', {
      name: 'Thêm thao tác trang',
      exact: true,
    });
    await expect(overflow).toBeFocused();
    const currentCrumb = await page
      .locator('[aria-current="page"]')
      .boundingBox();
    const primary = await page
      .getByRole('button', { name: 'Tạo người dùng', exact: true })
      .boundingBox();
    expect(
      currentCrumb &&
        primary &&
        primary.y >= currentCrumb.y + currentCrumb.height,
    ).toBeTruthy();
    await overflow.press('Enter');
    await expect(
      page.getByRole('menuitem', {
        name: 'Danh sách thành viên được phân quyền',
        exact: true,
      }),
    ).toHaveAttribute('href', '/app/access');
    await page
      .getByRole('menuitem', { name: /Thao tác cần điều kiện/ })
      .press('Enter');
    await expect(page.getByLabel('Số lần ghi')).toHaveText('0');
    await page.keyboard.press('Escape');
    const name = page.getByRole('textbox', {
      name: 'Tên hiển thị',
      exact: true,
    });
    const save = page.getByRole('button', {
      name: 'Lưu thay đổi',
      exact: true,
    });
    await name.fill('Nguyễn An ');
    await expect(save).toBeDisabled();
    await name.fill('Nguyễn Bình');
    await expect(save).toBeEnabled();
    await save.click();
    await expect(save).toBeDisabled();
    await expect(page.getByLabel('Số lần ghi')).toHaveText('1');
    const last = page.getByRole('textbox', {
      name: 'Thông tin minh họa 11',
      exact: true,
    });
    await last.focus();
    await expect
      .poll(async () => {
        const input = await last.boundingBox();
        const footer = await page
          .locator('[data-form-actions="sticky"]')
          .boundingBox();
        return Boolean(
          input && footer && input.y >= 0 && input.y + input.height <= footer.y,
        );
      })
      .toBe(true);
    await page.screenshot({
      path: testInfo.outputPath('foundation-desktop.png'),
      fullPage: true,
    });
  });

  test('narrow layout keeps full labels, input sizing and keyboard breadcrumb access', async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(url);
    await expect(
      page.getByRole('heading', { name: 'Nguyễn An', exact: true }),
    ).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      )
      .toBe(true);
    const name = page.getByRole('textbox', {
      name: 'Tên hiển thị',
      exact: true,
    });
    await expect(name).toHaveCSS('font-size', '16px');
    const breadcrumb = page.getByRole('navigation', {
      name: 'Đường dẫn trang',
    });
    await expect(breadcrumb.getByRole('button')).toHaveCount(0);
    const home = breadcrumb.getByRole('link', { name: 'Trang chủ' });
    await home.focus();
    await page.keyboard.press('Tab');
    await expect(
      breadcrumb.getByRole('link', { name: 'Quản trị', exact: true }),
    ).toBeFocused();
    await expect(page.locator('[aria-current="page"]')).toHaveText(
      'Nguyễn An — tài khoản vận hành khu trọ có tên dài',
    );
    await page.screenshot({
      path: testInfo.outputPath('foundation-narrow.png'),
      fullPage: true,
    });
  });
};
