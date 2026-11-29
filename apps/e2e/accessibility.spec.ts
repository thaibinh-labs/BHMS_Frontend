import AxeBuilder from '@axe-core/playwright';

import { expect, test, type Page } from './mock-test';

const signIn = async (page: Page, path: string) => {
  await page.goto(path);
  await page.getByLabel('Email', { exact: true }).fill('owner@local');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
};

// Serious and critical findings block a merge; minor ones are tracked in reviews.
const blockingViolations = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).analyze();

  return violations
    .filter(({ impact }) => impact === 'serious' || impact === 'critical')
    .map(({ id, impact, nodes }) => ({
      id,
      impact,
      targets: nodes.map((node) => node.target.join(' ')),
    }));
};

test(
  'login has no serious accessibility violations',
  { tag: '@smoke' },
  async ({ page }) => {
    await page.goto('/login');
    await expect(
      page.getByRole('heading', { name: 'Đăng nhập', exact: true }),
    ).toBeVisible();

    expect(await blockingViolations(page)).toEqual([]);
  },
);

for (const { name, path, heading } of [
  {
    name: 'Properties list',
    path: '/app/properties',
    heading: 'Khu trọ và phòng',
  },
  { name: 'Users list', path: '/app/users?scope=all', heading: 'Người dùng' },
]) {
  test(
    `${name} has no serious accessibility violations`,
    { tag: '@smoke' },
    async ({ page }) => {
      await signIn(page, path);
      await expect(
        page.getByRole('heading', { level: 1, name: heading, exact: true }),
      ).toBeVisible();

      expect(await blockingViolations(page)).toEqual([]);
    },
  );
}

// Full-suite coverage for the remaining released screens.
for (const path of ['/app', '/app/users?scope=all', '/app/audit?scope=all']) {
  test(`${path} has no serious accessibility violations`, async ({ page }) => {
    await signIn(page, path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);

    expect(await blockingViolations(page)).toEqual([]);
  });
}
