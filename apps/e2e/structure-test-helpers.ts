import { expect, type Page } from './mock-test';

export const chooseStructureFloor = async (page: Page, name: string) => {
  const segmented = page.getByRole('tab', { name, exact: true });
  await expect(
    segmented
      .or(page.getByRole('combobox', { name: 'Chọn tầng', exact: true }))
      .first(),
  ).toBeVisible();

  if (await segmented.count()) {
    await segmented.click();
    await expect(segmented).toHaveAttribute('aria-selected', 'true');

    return;
  }

  await page.getByRole('combobox', { name: 'Chọn tầng', exact: true }).click();
  const option = page.getByRole('option', { name, exact: true });
  await expect(
    option.or(page.getByRole('tab', { name, exact: true, selected: true })),
  ).toBeVisible();
  if (await option.isVisible()) await option.click();
  await expect(page).toHaveURL(/structureFloorId=/);
};
