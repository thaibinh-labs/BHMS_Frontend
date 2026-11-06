import { expect, test } from './mock-test';

for (const width of [375, 768, 1440]) {
  test(`Building validation keeps inputs and dialog actions in place at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/app/properties/10000000-0000-4000-8000-000000000001');
    await page.getByLabel('Email', { exact: true }).fill('manager@local');
    await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await page.getByRole('tab', { name: 'Theo cấu trúc', exact: true }).click();
    await page
      .getByRole('button', { name: 'Thêm tòa nhà', exact: true })
      .click();
    const dialog = page.getByRole('dialog');
    const code = dialog.getByLabel('Mã tòa nhà', { exact: true });
    const name = dialog.getByLabel('Tên tòa nhà', { exact: true });
    const submit = dialog.getByRole('button', {
      name: 'Tạo tòa nhà',
      exact: true,
    });
    await code.fill('B1');
    await name.fill('Draft building');
    await dialog.evaluate(async (element) => {
      await Promise.all(
        element.getAnimations().map((animation) => animation.finished),
      );
    });
    const controls = [code, name, submit];
    const before = await Promise.all(
      controls.map((control) => control.boundingBox()),
    );
    await submit.click();
    await expect(dialog.getByRole('alert')).toContainText('Mã đã được sử dụng');

    for (const [index, control] of controls.entries()) {
      const after = await control.boundingBox();
      expect(after).not.toBeNull();
      expect(Math.abs(after!.y - before[index]!.y)).toBeLessThanOrEqual(1);
      expect(
        Math.abs(after!.height - before[index]!.height),
      ).toBeLessThanOrEqual(1);
    }

    expect(Math.abs(before[0]!.y - before[1]!.y) <= 1).toBe(width >= 640);
    await expect(name).toHaveValue('Draft building');
  });
}
