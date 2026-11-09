import { expect, test, type Page } from './mock-test';

const manager = '00000000-0000-4000-8000-000000000002';
const propertyId = '10000000-0000-4000-8000-000000000001';

const propertyGroup = (page: Page) =>
  page.getByRole('group', { name: 'Khu trọ 1', exact: true });

// Toggling Owner on and off must keep the additional grant in the draft.
const checkOwnerDraft = async (page: Page) => {
  const container = propertyGroup(page);
  const owner = page.getByRole('checkbox', { name: 'Owner toàn hệ thống' });
  await owner.check();
  await owner.uncheck();
  await container.getByText('Quyền bổ sung (1)', { exact: true }).click();
  await expect(
    container.getByRole('checkbox', { name: /tenant\.manage/ }),
  ).toBeChecked();
  await container.getByText('Quyền từ vai trò (6)', { exact: true }).click();
};

// Property members have no Owner control.
const modes = [
  {
    mode: 'global',
    path: `/app/access/users/${manager}?scope=all`,
    container: propertyGroup,
    ownerDraft: checkOwnerDraft,
  },
  {
    mode: 'member',
    path: `/app/access/members/${manager}?propertyId=${propertyId}`,
    container: (page: Page) =>
      page.getByRole('form', { name: 'Phân quyền thành viên' }),
    ownerDraft: async () => {},
  },
  {
    mode: 'embedded',
    path: `/app/users/${manager}?scope=all&tab=access`,
    container: propertyGroup,
    ownerDraft: checkOwnerDraft,
  },
];

for (const width of [375, 1440]) {
  for (const { mode, path, container: getContainer, ownerDraft } of modes) {
    test(`${mode} shared assignment permissions and Owner drafts at ${width}px`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await page.getByLabel('Email', { exact: true }).fill('owner@local');
      await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
      await page
        .getByRole('button', { name: 'Đăng nhập', exact: true })
        .click();
      const container = getContainer(page);
      await expect(
        container.getByText('Từ vai trò: 6 · Bổ sung: 0 · Hiệu lực: 6'),
      ).toBeVisible();
      await container
        .getByText('Quyền từ vai trò (6)', { exact: true })
        .click();
      const inherited = container.getByRole('region', {
        name: 'Quyền từ vai trò',
      });
      await expect(inherited).toBeVisible();
      await expect(inherited.getByRole('checkbox')).toHaveCount(0);
      const additionalToggle = container
        .locator('summary')
        .filter({ hasText: 'Quyền bổ sung (0)' });
      await additionalToggle.focus();
      await page.keyboard.press('Enter');
      const grant = container.getByRole('checkbox', { name: /tenant\.manage/ });
      await expect(grant).toBeEnabled();
      await grant.check();
      await expect(
        container.getByText('Từ vai trò: 6 · Bổ sung: 1 · Hiệu lực: 7'),
      ).toBeVisible();

      await ownerDraft(page);

      await expect(
        page.getByRole('button', { name: 'Lưu thay đổi', exact: true }),
      ).toBeEnabled();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({
        path: testInfo.outputPath(`${mode}-${width}.png`),
        fullPage: true,
        animations: 'disabled',
      });
    });
  }
}
