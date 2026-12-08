import { http, HttpResponse } from 'msw';

import { manager, mount } from '@/app/__tests__/users-harness';
import { useNotifications } from '@/components/ui/notifications';
import { fixtureActors } from '@/lib/session/fixture-actors';
import { tokenStore } from '@/lib/session/token-store';
import { mockAccess } from '@/testing/mocks/access-fixtures';
import { server } from '@/testing/mocks/server';
import { screen, waitFor } from '@/testing/test-utils';

test.each([
  {
    path: '/app/users/new?scope=all',
    action: 'Tiếp tục',
    field: 'Email đăng nhập',
  },
  {
    path: `/app/users/${manager}?scope=all`,
    action: 'Lưu thông tin',
    field: 'Lý do chỉnh sửa',
  },
])(
  'local validation focuses the inline field without a summary, notification, or write: $path',
  async ({ path, action, field }) => {
    const writes = vi.fn();
    server.use(
      http.post('*/api/v1/users', () => {
        writes();

        return new HttpResponse(null, { status: 500 });
      }),
      http.put(`*/api/v1/users/${manager}`, () => {
        writes();

        return new HttpResponse(null, { status: 500 });
      }),
    );
    const { user } = await mount(path);
    if (action === 'Lưu thông tin')
      await user.click(
        await screen.findByRole('button', { name: 'Chỉnh sửa hồ sơ' }),
      );
    const name = await screen.findByLabelText('Tên hiển thị');
    if (action === 'Lưu thông tin') await user.type(name, ' changed');
    await user.click(screen.getByRole('button', { name: action }));
    const invalid = screen.getByLabelText(field);
    expect(invalid).toHaveAttribute('aria-invalid', 'true');
    expect(invalid).toHaveFocus();
    expect(invalid).toHaveAccessibleDescription(
      action === 'Tiếp tục'
        ? expect.stringContaining('Nhập email đăng nhập.')
        : 'Thông tin này là bắt buộc.',
    );
    expect(
      screen.queryByText('Kiểm tra thông tin trước khi tiếp tục'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /Thông tin chưa hợp lệ/ }),
    ).not.toBeInTheDocument();
    expect(useNotifications.getState().notifications).toHaveLength(0);
    expect(writes).not.toHaveBeenCalled();
  },
);

test('password 429 obeys Retry-After, clears secrets, and does not retry', async () => {
  const requests = vi.fn();
  server.use(
    http.post('*/api/v1/users/change-password', () => {
      requests();

      return HttpResponse.json(
        {},
        { status: 429, headers: { 'Retry-After': '60' } },
      );
    }),
  );
  const { user, client } = await mount('/app/users?scope=all');
  await user.click(await screen.findByRole('button', { name: /Tài khoản:/ }));
  await user.click(screen.getByRole('menuitem', { name: 'Đổi mật khẩu' }));
  await user.type(await screen.findByLabelText('Mật khẩu hiện tại'), 'demo');
  await user.type(screen.getByLabelText('Mật khẩu mới'), 'Synthetic-New-123!');
  await user.type(
    screen.getByLabelText('Xác nhận mật khẩu mới'),
    'Synthetic-New-123!',
  );
  await user.click(
    screen.getByRole('button', { name: 'Xác nhận đổi mật khẩu' }),
  );
  await screen.findByText('Hãy chờ 60 giây trước khi thử lại.');
  expect(screen.getByLabelText('Mật khẩu hiện tại')).toHaveValue('');
  expect(
    screen.getByRole('button', { name: 'Xác nhận đổi mật khẩu' }),
  ).toBeDisabled();
  expect(requests).toHaveBeenCalledTimes(1);
  expect(client.getMutationCache().getAll()).toHaveLength(0);
});

test('own-password cancel immediately clears failed input and reopening starts clean', async () => {
  const requests = vi.fn();
  server.use(
    http.post('*/api/v1/users/change-password', () => {
      requests();

      return HttpResponse.json(
        { errors: { currentPassword: ['Wrong password'] } },
        { status: 400 },
      );
    }),
  );
  const { user } = await mount('/app/users?scope=all');
  await user.click(await screen.findByRole('button', { name: /Tài khoản:/ }));
  await user.click(screen.getByRole('menuitem', { name: 'Đổi mật khẩu' }));
  const current = await screen.findByLabelText('Mật khẩu hiện tại');
  await waitFor(() => expect(current).toBeEnabled());
  await user.type(current, 'incorrect');
  await user.type(screen.getByLabelText('Mật khẩu mới'), 'Synthetic-New-123!');
  await user.type(
    screen.getByLabelText('Xác nhận mật khẩu mới'),
    'Synthetic-New-123!',
  );
  await user.click(
    screen.getByRole('button', { name: 'Xác nhận đổi mật khẩu' }),
  );
  await screen.findByText('Wrong password', { selector: 'form p' });
  await user.type(current, 'retained draft');
  expect(
    screen.queryByRole('button', { name: 'Tải lại dữ liệu' }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Đóng' }));
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  await user.click(screen.getByRole('button', { name: /Tài khoản:/ }));
  await user.click(screen.getByRole('menuitem', { name: 'Đổi mật khẩu' }));
  expect(await screen.findByLabelText('Mật khẩu hiện tại')).toHaveValue('');
  expect(requests).toHaveBeenCalledTimes(1);
});

test('account with no Property options or administration can change own password and locally end its session', async () => {
  mockAccess[fixtureActors.Manager.id].assignments = [];
  const { user, client, router } = await mount(
    '/app/users?scope=all',
    'manager',
  );
  await screen.findByText('Không có quyền truy cập');
  await user.click(screen.getByRole('button', { name: /Tài khoản:/ }));
  await user.click(screen.getByRole('menuitem', { name: 'Đổi mật khẩu' }));
  const current = await screen.findByLabelText('Mật khẩu hiện tại');
  await waitFor(() => expect(current).toBeEnabled());
  await user.type(current, 'demo');
  await user.type(screen.getByLabelText('Mật khẩu mới'), 'Synthetic-New-123!');
  await user.type(
    screen.getByLabelText('Xác nhận mật khẩu mới'),
    'Synthetic-New-123!',
  );
  await user.click(
    screen.getByRole('button', { name: 'Xác nhận đổi mật khẩu' }),
  );
  await screen.findByText('Đã đổi mật khẩu. Vui lòng đăng nhập lại.');
  expect(useNotifications.getState().notifications).toMatchObject([
    { type: 'success', resource: 'users:own-password' },
  ]);
  expect(router.state.location.pathname).toBe('/login');
  expect(tokenStore.read()).toBeNull();
  await waitFor(() => expect(client.getQueryCache().getAll()).toHaveLength(0));
  expect(client.getMutationCache().getAll()).toHaveLength(0);
});

test('closing a dirty own-password dialog immediately clears secrets and visibility', async () => {
  const { user } = await mount('/app/users?scope=all');
  await user.click(await screen.findByRole('button', { name: /Tài khoản:/ }));
  await user.click(screen.getByRole('menuitem', { name: 'Đổi mật khẩu' }));
  const password = await screen.findByLabelText('Mật khẩu mới');
  await waitFor(() => expect(password).toBeEnabled());
  await user.type(password, 'Synthetic-New-123!');
  await user.click(screen.getByRole('button', { name: 'Hiện mật khẩu mới' }));
  expect(password).toHaveAttribute('type', 'text');
  await user.click(screen.getByRole('button', { name: 'Đóng' }));
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  await waitFor(() =>
    expect(screen.getByRole('button', { name: /Tài khoản:/ })).not.toHaveStyle(
      'pointer-events: none',
    ),
  );
  await user.click(screen.getByRole('button', { name: /Tài khoản:/ }));
  await user.click(screen.getByRole('menuitem', { name: 'Đổi mật khẩu' }));
  expect(await screen.findByLabelText('Mật khẩu mới')).toHaveValue('');
  expect(screen.getByLabelText('Mật khẩu mới')).toHaveAttribute(
    'type',
    'password',
  );
});
