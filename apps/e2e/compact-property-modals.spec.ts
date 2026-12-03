import { clickPageAction, dismiss, exits } from './dialog.helpers';
import { expect, test, type Page } from './mock-test';

const propertyId = '10000000-0000-4000-8000-000000000001';
const buildingId = '30000000-0000-4000-8000-000000000001';

const signIn = async (page: Page) => {
  await page.getByLabel('Email', { exact: true }).fill('owner@local');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
};

const cases = [
  {
    noun: 'khu trọ',
    path: '/app/properties?',
    opener: 'Tạo khu trọ',
    prepare: async () => {},
    createdLink: 'MODAL · Modal created',
  },
  {
    noun: 'tòa nhà',
    path: `/app/properties/${propertyId}?propertyId=${propertyId}&`,
    opener: 'Thêm tòa nhà',
    prepare: (page: Page) =>
      page.getByRole('tab', { name: 'Theo cấu trúc', exact: true }).click(),
    createdLink: 'Chi tiết tòa nhà MODAL',
  },
  {
    noun: 'tầng',
    path: `/app/properties/${propertyId}/buildings/${buildingId}?propertyId=${propertyId}&`,
    opener: 'Tạo tầng',
    prepare: async () => {},
    createdLink: 'MODAL · Modal created',
  },
];

const formBodyFits = (page: Page) =>
  page
    .getByRole('dialog')
    .locator('form > div')
    .first()
    .evaluate((element) => element.scrollHeight === element.clientHeight);

for (const width of [375, 768, 1440]) {
  test(`compact create dialogs preserve lists, focus and dismissal at ${width}px`, async ({
    page,
  }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width, height: 650 });

    for (const {
      noun,
      path,
      opener: openerName,
      prepare,
      createdLink,
    } of cases) {
      await page.goto(`${path}q=MODAL&status=active&page=2`);
      await signIn(page);
      await prepare(page);
      const opener = page.getByRole('button', {
        name: openerName,
        exact: true,
      });
      await expect(opener).toBeVisible();
      const url = page.url();
      const title = await page.getByRole('heading', { level: 1 }).textContent();
      const dialog = page.getByRole('dialog');

      for (const exit of exits) {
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
          .toBeCloseTo(Math.min(available - 32, 832), 0);
        await dismiss(page, exit);
        await expect(opener).toBeFocused();
      }

      await opener.scrollIntoViewIfNeeded();
      const scrollBefore = await page.evaluate(() => window.scrollY);
      await opener.click();
      await dialog.getByLabel(`Mã ${noun}`, { exact: true }).fill('MODAL');
      await dialog
        .getByLabel(`Tên ${noun}`, { exact: true })
        .fill('Modal created');
      await dialog
        .getByRole('button', { name: `Tạo ${noun}`, exact: true })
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
      const created = page.getByRole('link', {
        name: createdLink,
        exact: true,
      });
      await expect(created).toBeVisible();
      await created.focus();
      await page.keyboard.press('Enter');
      const edit = page.getByRole('button', {
        name: `Chỉnh sửa ${noun}`,
        exact: true,
      });

      for (const exit of exits) {
        await edit.click();
        await expect(
          dialog.getByLabel(`Tên ${noun}`, { exact: true }),
        ).toHaveValue('Modal created');
        await dialog
          .getByLabel(`Tên ${noun}`, { exact: true })
          .fill('Discarded edit');
        await dismiss(page, exit);
        await expect(edit).toBeFocused();
      }

      for (const exit of exits) {
        await clickPageAction(page, `Ngưng hoạt động ${noun}`);
        await expect(dialog.getByLabel('Lý do', { exact: true })).toHaveValue(
          '',
        );
        await expect(dialog.getByRole('checkbox')).not.toBeChecked();
        await dialog
          .getByLabel('Lý do', { exact: true })
          .fill('Discarded lifecycle reason');
        await dialog.getByRole('checkbox').check();
        await dismiss(page, exit);
      }
    }
  });

  test(`Property create dialog scrolls its body and traps focus on a short screen at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 700 });
    await page.goto('/app/properties');
    await signIn(page);
    await page
      .getByRole('button', { name: 'Tạo khu trọ', exact: true })
      .click();
    const dialog = page.getByRole('dialog');
    await expect.poll(() => formBodyFits(page)).toBe(true);

    await page.setViewportSize({ width, height: 320 });
    await expect(dialog).toBeInViewport({ ratio: 1 });
    await expect(
      dialog.getByRole('group', { name: 'Thao tác biểu mẫu' }),
    ).toBeInViewport({ ratio: 1 });
    expect(await formBodyFits(page)).toBe(false);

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

    await page.setViewportSize({ width, height: 700 });
    await expect.poll(() => formBodyFits(page)).toBe(true);
    await page.screenshot({
      path: testInfo.outputPath(`property-modal-${width}.png`),
    });
  });
}
