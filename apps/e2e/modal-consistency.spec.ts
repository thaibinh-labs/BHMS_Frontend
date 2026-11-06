import { expect, test, type Page } from './mock-test';

// Synthetic passwords only; do not record credential-entry scenarios.
test.use({ trace: 'off', video: 'off', screenshot: 'off' });
const target = '00000000-0000-4000-8000-000000000002';
const targetUrl = `/app/users/${target}?scope=all`;

type Dismissal = 'cancel' | 'close' | 'escape' | 'outside';

const exits: Dismissal[] = ['cancel', 'close', 'escape', 'outside'];

const signIn = async (page: Page, path = targetUrl) => {
  await page.goto(path);
  await page.getByLabel('Email', { exact: true }).fill('owner@local');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('demo');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
};

const dismiss = async (
  page: Page,
  exit: Dismissal,
  role: 'dialog' | 'alertdialog' = 'dialog',
) => {
  const dialog = page.getByRole(role);
  const actions: Record<Dismissal, () => Promise<unknown>> = {
    cancel: () =>
      dialog.getByRole('button', { name: 'Hủy', exact: true }).click(),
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

const openPassword = async (page: Page, kind: 'own' | 'reset') => {
  if (kind === 'own') {
    await page.getByRole('button', { name: /Tài khoản:/ }).click();
    await page
      .getByRole('menuitem', { name: 'Đổi mật khẩu', exact: true })
      .click();
  } else
    await page
      .getByRole('button', { name: 'Đặt lại mật khẩu', exact: true })
      .click();
  await expect(
    page.getByRole('dialog').getByLabel('Mật khẩu mới', { exact: true }),
  ).toBeEnabled();
  await expect(
    page.getByRole('dialog').getByRole('button', {
      name:
        kind === 'own' ? 'Xác nhận đổi mật khẩu' : 'Xác nhận đặt lại mật khẩu',
      exact: true,
    }),
  ).toHaveClass(/\bbg-primary\b/);
};

for (const width of [375, 1440]) {
  for (const kind of ['own', 'reset'] as const) {
    test(`${kind} password resets drafts and visibility on every exit at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 650 });
      await signIn(page);

      for (const exit of exits) {
        await openPassword(page, kind);
        const dialog = page.getByRole('dialog');
        const labels =
          kind === 'own'
            ? ['Mật khẩu hiện tại', 'Mật khẩu mới', 'Xác nhận mật khẩu mới']
            : ['Mật khẩu mới', 'Xác nhận mật khẩu mới'];

        for (const label of labels) {
          const input = dialog.getByLabel(label, { exact: true });
          await expect(input).toHaveValue('');
          await expect(input).toHaveAttribute('type', 'password');
          await input.fill('Synthetic-discard-123!');
          await dialog
            .getByRole('button', {
              name: `Hiện ${label.toLocaleLowerCase('vi')}`,
              exact: true,
            })
            .click();
          await expect(input).toHaveAttribute('type', 'text');
        }

        if (kind === 'reset') {
          await expect(dialog.getByLabel('Lý do', { exact: true })).toHaveValue(
            '',
          );
          await expect(dialog.getByRole('checkbox')).not.toBeChecked();
          await dialog
            .getByLabel('Lý do', { exact: true })
            .fill('Discarded reason');
          await dialog.getByRole('checkbox').check();
        }

        await expect(dialog).toBeInViewport({ ratio: 1 });
        await expect
          .poll(() =>
            page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          )
          .toBe(true);
        await dismiss(page, exit);
        const opener =
          kind === 'own'
            ? page.getByRole('button', { name: /Tài khoản:/ })
            : page.getByRole('button', {
                name: 'Đặt lại mật khẩu',
                exact: true,
              });
        await expect(opener).toBeFocused();
      }

      await openPassword(page, kind);
      await expect(
        page.getByRole('dialog').getByLabel('Mật khẩu mới', { exact: true }),
      ).toHaveValue('');
      await dismiss(page, 'cancel');
    });
  }
}

for (const kind of ['own', 'reset'] as const) {
  test(`${kind} password preserves validation and blocks all exits during a failed save`, async ({
    page,
  }) => {
    await signIn(page);
    await openPassword(page, kind);
    const dialog = page.getByRole('dialog');
    const save = dialog.getByRole('button', {
      name:
        kind === 'own' ? 'Xác nhận đổi mật khẩu' : 'Xác nhận đặt lại mật khẩu',
      exact: true,
    });

    if (kind === 'own')
      await dialog
        .getByLabel('Mật khẩu hiện tại', { exact: true })
        .fill('demo');
    else {
      await dialog.getByLabel('Lý do', { exact: true }).fill('Synthetic reset');
      await dialog.getByRole('checkbox').check();
    }

    await dialog
      .getByLabel('Mật khẩu mới', { exact: true })
      .fill('Synthetic-new-123!');
    await dialog
      .getByLabel('Xác nhận mật khẩu mới', { exact: true })
      .fill('mismatch');
    await save.click();
    await expect(
      dialog.getByText('Mật khẩu xác nhận không khớp.', { exact: true }),
    ).toBeVisible();
    await expect(
      dialog.getByLabel('Xác nhận mật khẩu mới', { exact: true }),
    ).toBeFocused();
    await dialog
      .getByLabel('Xác nhận mật khẩu mới', { exact: true })
      .fill('Synthetic-new-123!');
    await page.evaluate(
      async (path) => {
        const browserModule = '/src/testing/mocks/browser.ts';
        const mswModule = '/node_modules/.vite/deps/msw.js';
        const { worker } = await import(/* @vite-ignore */ browserModule);
        const { http, HttpResponse } = await import(
          /* @vite-ignore */ mswModule
        );
        const gate = new Promise<void>((resolve) =>
          Object.assign(window, { releaseModalSave: resolve }),
        );
        worker.use(
          http.post(`*${path}`, async () => {
            await gate;

            return HttpResponse.json(
              { errors: { newPassword: ['Synthetic password rejected'] } },
              { status: 400 },
            );
          }),
        );
      },
      kind === 'own'
        ? '/api/v1/users/change-password'
        : `/api/v1/users/${target}/reset-password`,
    );
    await save.click();
    await expect(save).toHaveAttribute('aria-busy', 'true');
    await expect(
      dialog.getByRole('button', { name: 'Hủy', exact: true }),
    ).toBeDisabled();
    await expect(
      dialog.getByRole('button', { name: 'Đóng hộp thoại', exact: true }),
    ).toBeDisabled();
    await page.keyboard.press('Escape');
    await page.mouse.click(4, 4);
    await expect(dialog).toBeVisible();
    await page.evaluate(() =>
      (
        window as unknown as { releaseModalSave: () => void }
      ).releaseModalSave(),
    );
    await expect(
      dialog.getByText('Synthetic password rejected', { exact: true }),
    ).toBeVisible();
    await expect(
      dialog.getByLabel('Mật khẩu mới', { exact: true }),
    ).toHaveValue('');
    await expect(
      dialog.getByLabel('Xác nhận mật khẩu mới', { exact: true }),
    ).toHaveValue('');
    await dismiss(page, 'outside');
    await openPassword(page, kind);
    await expect(page.getByRole('dialog').getByRole('alert')).toHaveCount(0);
    await dismiss(page, 'cancel');
  });
}

test('User status dismissal resets reason and confirmation without discarding the profile draft', async ({
  page,
}) => {
  await signIn(page);

  for (const exit of exits) {
    await page
      .getByRole('button', { name: 'Ngưng tài khoản', exact: true })
      .click();
    const dialog = page.getByRole('dialog');
    await expect(
      dialog.getByRole('button', {
        name: 'Xác nhận ngưng tài khoản',
        exact: true,
      }),
    ).toHaveClass(/\bbg-destructive\b/);
    await expect(dialog.getByLabel('Lý do', { exact: true })).toHaveValue('');
    await expect(dialog.getByRole('checkbox')).not.toBeChecked();
    await dialog
      .getByLabel('Lý do', { exact: true })
      .fill('Discarded lifecycle reason');
    await dialog.getByRole('checkbox').check();
    await dismiss(page, exit);
  }

  await page
    .getByRole('button', { name: 'Chỉnh sửa hồ sơ', exact: true })
    .click();
  await page
    .getByLabel('Tên hiển thị', { exact: true })
    .fill('Retained profile draft');
  await openPassword(page, 'own');
  await page
    .getByRole('dialog')
    .getByLabel('Mật khẩu mới', { exact: true })
    .fill('Synthetic-discard-123!');
  await dismiss(page, 'escape');
  await expect(page.getByLabel('Tên hiển thị', { exact: true })).toHaveValue(
    'Retained profile draft',
  );
  await page
    .getByRole('link', { name: 'Quay lại danh sách', exact: true })
    .click();
  await expect(
    page.getByRole('alertdialog', { name: 'Bỏ thay đổi chưa lưu?' }),
  ).toBeVisible();
});

test('Access business confirmations dismiss consistently and retain the page draft', async ({
  page,
}) => {
  await signIn(page, `${targetUrl}&tab=access`);
  const owner = page.getByRole('checkbox', {
    name: 'Owner toàn hệ thống',
    exact: true,
  });
  await owner.check();
  const save = page.getByRole('button', { name: 'Lưu thay đổi', exact: true });

  for (const exit of exits) {
    await save.click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole('button', { name: 'Hủy', exact: true }),
    ).toBeFocused();
    await dismiss(page, exit, 'alertdialog');
    await expect(owner).toBeChecked();
    await expect(save).toBeFocused();
  }
});
