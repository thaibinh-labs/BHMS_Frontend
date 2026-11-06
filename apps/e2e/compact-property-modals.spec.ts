import { expect, test } from './mock-test';

const propertyId = '10000000-0000-4000-8000-000000000001';
const buildingId = '30000000-0000-4000-8000-000000000001';

const cases = [
  { noun: 'khu trọ', path: '/app/properties' },
  {
    noun: 'tòa nhà',
    path: `/app/properties/${propertyId}?propertyId=${propertyId}`,
  },
  {
    noun: 'tầng',
    path: `/app/properties/${propertyId}/buildings/${buildingId}?propertyId=${propertyId}`,
  },
];

for (const width of [375, 768, 1440]) {
  test(`compact create dialogs preserve lists, focus and dismissal at ${width}px`, async ({
    page,
  }, testInfo) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width, height: 650 });

    for (const { noun, path } of cases) {
      await page.goto(
        `${path}${path.includes('?') ? '&' : '?'}q=MODAL&status=active&page=2`,
      );
      await page.getByLabel('Email', { exact: true }).fill('owner@local');
      await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
      await page
        .getByRole('button', { name: 'Đăng nhập', exact: true })
        .click();
      if (noun === 'tòa nhà')
        await page
          .getByRole('tab', { name: 'Theo cấu trúc', exact: true })
          .click();
      const opener = page.getByRole('button', {
        name: noun === 'tòa nhà' ? 'Thêm tòa nhà' : `Tạo ${noun}`,
        exact: true,
      });
      await expect(opener).toBeVisible();
      const url = page.url();
      const title = await page.getByRole('heading', { level: 1 }).textContent();
      const dialog = page.getByRole('dialog');

      for (const dismissal of ['cancel', 'close', 'escape', 'outside']) {
        await opener.click();
        await expect(dialog).toBeVisible();
        await expect(
          dialog.getByLabel(`Mã ${noun}`, { exact: true }),
        ).toHaveValue('');
        await dialog.getByLabel(`Mã ${noun}`, { exact: true }).fill('Dirty');
        await expect(page).toHaveURL(url);
        await expect(dialog).toBeInViewport({ ratio: 1 });
        // Stable scrollbar gutters reduce the containing viewport on scrolling pages.
        const available = await page.evaluate(
          () => document.documentElement.getBoundingClientRect().width,
        );
        await expect
          .poll(async () => (await dialog.boundingBox())!.width)
          .toBeCloseTo(Math.min(available - 32, 768), 0);
        if (dismissal === 'cancel')
          await dialog
            .getByRole('button', { name: 'Hủy', exact: true })
            .click();
        if (dismissal === 'close')
          await dialog.getByRole('button', { name: 'Đóng hộp thoại' }).click();
        if (dismissal === 'escape') await page.keyboard.press('Escape');
        if (dismissal === 'outside') await page.mouse.click(4, 4);
        await expect(dialog).toBeHidden();
        await expect(page.getByRole('alertdialog')).toHaveCount(0);
        await expect(opener).toBeFocused();
      }

      await opener.scrollIntoViewIfNeeded();
      const scrollBefore = await page.evaluate(() => window.scrollY);
      await opener.click();

      if (noun === 'khu trọ') {
        await expect
          .poll(() =>
            dialog
              .locator('form > div')
              .first()
              .evaluate(
                (element) => element.scrollHeight === element.clientHeight,
              ),
          )
          .toBe(true);
        await page.setViewportSize({ width, height: 320 });
        await expect(dialog).toBeInViewport({ ratio: 1 });
        await expect(
          dialog.getByRole('group', { name: 'Thao tác biểu mẫu' }),
        ).toBeInViewport({ ratio: 1 });
        expect(
          await dialog
            .locator('form > div')
            .first()
            .evaluate((element) => element.scrollHeight > element.clientHeight),
        ).toBe(true);

        for (let index = 0; index < 9; index++) {
          await page.keyboard.press('Tab');
          expect(
            await dialog.evaluate((element) =>
              element.contains(document.activeElement),
            ),
          ).toBe(true);
        }

        await page.screenshot({
          path: testInfo.outputPath(`property-modal-short-${width}.png`),
        });
        await page.setViewportSize({ width, height: 650 });
        await expect
          .poll(() =>
            dialog
              .locator('form > div')
              .first()
              .evaluate(
                (element) => element.scrollHeight === element.clientHeight,
              ),
          )
          .toBe(true);
        await page.screenshot({
          path: testInfo.outputPath(`property-modal-${width}.png`),
        });
      }

      await dialog.getByLabel(`Mã ${noun}`, { exact: true }).fill('MODAL');
      await dialog
        .getByLabel(`Tên ${noun}`, { exact: true })
        .fill('Modal created');
      await dialog
        .getByRole('button', {
          name: `Tạo ${noun}`,
          exact: true,
        })
        .click();
      await expect(dialog).toBeHidden();
      await expect(page).toHaveURL(url);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title!);
      await expect(page.getByLabel(`Tìm ${noun}`, { exact: true })).toHaveValue(
        'MODAL',
      );
      await expect(opener).toBeFocused();
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBe(scrollBefore);
      const reset = page.getByRole('button', { name: 'Xóa bộ lọc' });
      await expect(reset.locator('svg')).toHaveCount(1);
      await reset.click();
      const createdLink =
        noun === 'tòa nhà'
          ? page.getByRole('link', {
              name: 'Chi tiết tòa nhà MODAL',
              exact: true,
            })
          : page.getByRole('link', {
              name: 'MODAL · Modal created',
              exact: true,
            });
      await expect(createdLink).toBeVisible();
      await createdLink.focus();
      await page.keyboard.press('Enter');
      const edit = page.getByRole('button', {
        name: `Chỉnh sửa ${noun}`,
        exact: true,
      });

      for (const dismissal of ['cancel', 'close', 'escape', 'outside']) {
        await edit.click();
        await expect(
          dialog.getByLabel(`Tên ${noun}`, { exact: true }),
        ).toHaveValue('Modal created');
        await dialog
          .getByLabel(`Tên ${noun}`, { exact: true })
          .fill('Discarded edit');
        if (dismissal === 'cancel')
          await dialog
            .getByRole('button', { name: 'Hủy', exact: true })
            .click();
        if (dismissal === 'close')
          await dialog.getByRole('button', { name: 'Đóng hộp thoại' }).click();
        if (dismissal === 'escape') await page.keyboard.press('Escape');
        if (dismissal === 'outside') await page.mouse.click(4, 4);
        await expect(dialog).toBeHidden();
        await expect(page.getByRole('alertdialog')).toHaveCount(0);
        await expect(edit).toBeFocused();
      }

      for (const dismissal of ['cancel', 'close', 'escape', 'outside']) {
        const label = `Ngưng hoạt động ${noun}`;
        const direct = page.getByRole('button', { name: label, exact: true });

        if (await direct.isVisible()) await direct.click();
        else {
          await page
            .getByRole('button', { name: 'Thêm thao tác trang', exact: true })
            .click();
          await page
            .getByRole('menuitem', { name: label, exact: true })
            .click();
        }

        await expect(dialog.getByLabel('Lý do', { exact: true })).toHaveValue(
          '',
        );
        await expect(dialog.getByRole('checkbox')).not.toBeChecked();
        await dialog
          .getByLabel('Lý do', { exact: true })
          .fill('Discarded lifecycle reason');
        await dialog.getByRole('checkbox').check();
        if (dismissal === 'cancel')
          await dialog
            .getByRole('button', { name: 'Hủy', exact: true })
            .click();
        if (dismissal === 'close')
          await dialog
            .getByRole('button', { name: 'Đóng hộp thoại', exact: true })
            .click();
        if (dismissal === 'escape') await page.keyboard.press('Escape');
        if (dismissal === 'outside') await page.mouse.click(4, 4);
        await expect(dialog).toHaveCount(0);
        await expect(page.getByRole('alertdialog')).toHaveCount(0);
      }
    }
  });
}
