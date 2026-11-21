import { expect, smokeAt, test, type Page } from './mock-test';

test.use({ trace: 'off', video: 'off', screenshot: 'off' });

const chooseEnglish = async (page: Page) => {
  const header = page.getByRole('button', { name: /^Ngôn ngữ/ });

  if (await header.isVisible()) {
    await header.click();
    await page.getByRole('menuitemradio', { name: /English/ }).click();
  } else {
    // Phones keep one row in the account menu that switches the language.
    await page.getByRole('button', { name: /^Tài khoản/ }).click();
    await page.getByRole('menuitem', { name: /^Ngôn ngữ/ }).click();
  }
};

const signIn = async (page: Page, path: string) => {
  await page.goto(path);
  await page.getByLabel('Email', { exact: true }).fill('owner@local');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
};

for (const width of [375, 1440]) {
  test(
    `language changes preserve onboarding drafts and selection at ${width}px`,
    { tag: smokeAt(width, 1440) },
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await signIn(page, '/app/users/new?scope=all');
      const login = page.getByLabel('Email đăng nhập', { exact: true });
      await login.fill('draft@example.test');
      await page
        .getByLabel('Tên hiển thị', { exact: true })
        .fill('Tên giữ nguyên');
      await page
        .getByLabel('Mật khẩu ban đầu', { exact: true })
        .fill('Synthetic1!');
      await page
        .getByLabel('Xác nhận mật khẩu', { exact: true })
        .fill('Synthetic1!');
      await chooseEnglish(page);
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expect(page.getByLabel('Login email', { exact: true })).toHaveValue(
        'draft@example.test',
      );
      await expect(
        page.getByLabel('Display name', { exact: true }),
      ).toHaveValue('Tên giữ nguyên');
      await expect(
        page.getByLabel('Initial password', { exact: true }),
      ).toHaveValue('Synthetic1!');

      // Phones have no header language button; focus returns to the account menu there.
      // eslint-disable-next-line playwright/no-conditional-in-test
      if (width >= 640) {
        // eslint-disable-next-line playwright/no-conditional-expect
        await expect(
          page.getByRole('button', { name: 'Language: EN', exact: true }),
        ).toBeFocused();
      }

      await expect(page).toHaveTitle(/Account setup/);
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        )
        .toBe(true);
      // Explicit reload verifies preference persistence, not draft persistence across reloads.
      await page.reload();
      await expect(
        page.getByRole('button', { name: /^Language:/ }),
      ).toBeVisible();
    },
  );
}

test('Audit detail return restores stable action focus after a language change', async ({
  page,
}) => {
  await signIn(page, '/app/audit?scope=all');
  await expect(
    page.getByRole('table', { name: 'Lịch sử thao tác' }),
  ).toBeVisible();
  const link = page.locator('a[data-audit-focus]').first();
  const identity = await link.getAttribute('data-audit-focus');
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('region', { name: 'Chi tiết sự kiện' }),
  ).toBeVisible();
  await chooseEnglish(page);
  await expect(
    page.getByRole('region', { name: 'Event details' }),
  ).toBeVisible();
  await page.goBack();
  await expect(page.locator(`a[data-audit-focus="${identity}"]`)).toBeFocused();
});
