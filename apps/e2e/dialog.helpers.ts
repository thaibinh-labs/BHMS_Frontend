import { expect, type Locator, type Page } from '@playwright/test';

export type Dismissal = 'cancel' | 'close' | 'escape' | 'outside';

export const exits: Dismissal[] = ['cancel', 'close', 'escape', 'outside'];

export const dismiss = async (
  page: Page,
  exit: Dismissal,
  role: 'dialog' | 'alertdialog' = 'dialog',
) => {
  const dialog = page.getByRole(role);
  const actions: Record<Dismissal, () => Promise<unknown>> = {
    cancel: () =>
      dialog.getByRole('button', { name: 'Đóng', exact: true }).click(),
    close: () =>
      dialog
        .getByRole('button', { name: 'Đóng hộp thoại', exact: true })
        .click(),
    escape: () => page.keyboard.press('Escape'),
    outside: () => page.mouse.click(4, 4),
  };
  await actions[exit]();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
};

/** Clicks `direct` when the viewport shows it, otherwise opens `menu` and clicks `item`. */
export const clickDirectOrFromMenu = async (
  direct: Locator,
  menu: Locator,
  item: Locator,
) => {
  if (await direct.isVisible()) return direct.click();
  await menu.click();

  return item.click();
};

/** Clicks a page action, opening the overflow menu when the viewport hides it. */
export const clickPageAction = (page: Page, name: string) =>
  clickDirectOrFromMenu(
    page.getByRole('button', { name, exact: true }),
    page.getByRole('button', { name: 'Thêm thao tác trang', exact: true }),
    page.getByRole('menuitem', { name, exact: true }),
  );
