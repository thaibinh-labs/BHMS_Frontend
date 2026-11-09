import { test } from './browser-zoom-test';
import { expect, type Page } from './mock-test';
import { prepareRoomWorkspace, roomPropertyId } from './room-phase3-fixtures';

const openCommand = async (page: Page, name: string) => {
  const direct = page.getByRole('button', { name, exact: true });

  if (await direct.isVisible()) await direct.click();
  else {
    await page
      .getByRole('button', { name: 'Thêm thao tác trang', exact: true })
      .click();
    await page.getByRole('menuitem', { name, exact: true }).click();
  }
};

for (const width of [375, 768, 1440]) {
  test(`lifecycle confirmation grouping and conditional errors at ${width}px`, async ({
    page,
  }, info) => {
    await prepareRoomWorkspace(page, width);
    await openCommand(page, 'Ngưng hoạt động khu trọ');
    const dialog = page.getByRole('dialog');
    const reason = dialog.getByLabel('Lý do', { exact: true });
    const checkbox = dialog.getByRole('checkbox');
    const submit = dialog.getByRole('button', {
      name: 'Xác nhận',
      exact: true,
    });
    await expect(reason).toBeFocused();
    await expect(dialog.getByRole('alert')).toHaveCount(0);
    await expect(reason).not.toHaveAttribute('aria-describedby');
    const label = dialog.locator('label[for="field-confirmation"]');
    // Wait for the shared opening animation before comparing geometry.
    await dialog.evaluate(async (element) => {
      await Promise.all(
        element.getAnimations().map((animation) => animation.finished),
      );
    });
    const inputBox = (await reason.boundingBox())!;
    const labelBox = (await label.boundingBox())!;
    expect(labelBox.y - inputBox.y - inputBox.height).toBeCloseTo(16, 0);
    expect(labelBox.height).toBeGreaterThanOrEqual(44);
    const availableWidth = await page.evaluate(
      () => document.documentElement.getBoundingClientRect().width,
    );
    expect((await dialog.boundingBox())!.width).toBeCloseTo(
      Math.min(512, availableWidth - 32),
      0,
    );
    await page.screenshot({
      path: info.outputPath(`property-confirmation-valid-${width}.png`),
    });
    await submit.click();
    await expect(reason).toHaveAttribute('aria-invalid', 'true');
    await expect(reason).toHaveAttribute('aria-describedby', /.+/);
    const reasonErrorId = await reason.getAttribute('aria-describedby');
    await expect(dialog.locator(`[id="${reasonErrorId}"]`)).toHaveAttribute(
      'role',
      'alert',
    );
    await expect(reason).toBeFocused();
    await reason.fill('Review lifecycle confirmation layout');
    await submit.click();
    await expect(checkbox).toHaveAttribute('aria-invalid', 'true');
    await expect(checkbox).toHaveAttribute(
      'aria-describedby',
      'error-confirmation',
    );
    const error = dialog.locator('#error-confirmation');
    await expect(error).toHaveAttribute('role', 'alert');
    const errorBox = (await error.boundingBox())!;
    const currentLabelBox = (await label.boundingBox())!;
    expect(errorBox.y - currentLabelBox.y - currentLabelBox.height).toBeCloseTo(
      8,
      0,
    );
    await page.screenshot({
      path: info.outputPath(`property-confirmation-errors-${width}.png`),
    });
    await page.setViewportSize({ width, height: 320 });
    await expect(dialog).toBeInViewport({ ratio: 1 });
    expect(
      await dialog.evaluate(
        (element) => element.scrollWidth <= element.clientWidth,
      ),
    ).toBe(true);
    const body = dialog.locator('form > div').first();
    expect(
      await body.evaluate(
        (element) => element.scrollHeight > element.clientHeight,
      ),
    ).toBe(true);
    await label.scrollIntoViewIfNeeded();
    await expect(label).toBeInViewport({ ratio: 1 });
    await expect(submit).toBeInViewport({ ratio: 1 });
    await page.screenshot({
      path: info.outputPath(`property-confirmation-short-${width}.png`),
    });
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(page).toHaveURL(
      new RegExp(`/app/properties/${roomPropertyId}`),
    );
  });
}

test('confirmation remains usable at actual 200% browser zoom', async ({
  browserZoom,
}, info) => {
  const { page, zoomTo200Percent } = browserZoom;
  await prepareRoomWorkspace(page, 1440);
  await openCommand(page, 'Ngưng hoạt động khu trọ');
  const initialDpr = await page.evaluate(() => devicePixelRatio);
  await zoomTo200Percent();
  expect(await page.evaluate(() => devicePixelRatio)).toBeCloseTo(
    initialDpr * 2,
  );
  expect(await page.evaluate(() => innerWidth)).toBe(720);
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeInViewport({ ratio: 1 });
  await dialog.getByRole('button', { name: 'Xác nhận', exact: true }).click();
  await expect(dialog.getByLabel('Lý do', { exact: true })).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  await page.setViewportSize({ width: 1440, height: 640 });
  expect(await page.evaluate(() => innerHeight)).toBe(320);
  await expect(dialog).toBeInViewport({ ratio: 1 });
  expect(
    await dialog.evaluate(
      (element) => element.scrollWidth <= element.clientWidth,
    ),
  ).toBe(true);
  const label = dialog.locator('label[for="field-confirmation"]');
  await label.scrollIntoViewIfNeeded();
  await expect(label).toBeInViewport({ ratio: 1 });
  await expect(
    dialog.getByRole('button', { name: 'Xác nhận', exact: true }),
  ).toBeInViewport({ ratio: 1 });
  await page.screenshot({
    path: info.outputPath('property-confirmation-200-percent.png'),
  });
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});
