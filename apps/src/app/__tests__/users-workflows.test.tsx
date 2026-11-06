import { QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';

import AppRoot from '@/app/routes/app/root';
import UsersRoute from '@/app/routes/app/users';
import LoginRoute from '@/app/routes/auth/login';
import { Notifications, useNotifications } from '@/components/ui/notifications';
import { ProtectedRoute } from '@/lib/auth';
import { createAppQueryClient } from '@/lib/react-query';
import { fixtureActors } from '@/lib/session/fixture-actors';
import { createHttpSessionPort } from '@/lib/session/http-session-port';
import { SessionCacheBoundary } from '@/lib/session/session-cache-boundary';
import { SessionProvider } from '@/lib/session/session-provider';
import { tokenStore } from '@/lib/session/token-store';
import {
  fixtureIds,
  mockAccess,
  mockAccounts,
  mockRoles,
  resetAccessFixtures,
} from '@/testing/mocks/access-fixtures';
import { resetMockSession } from '@/testing/mocks/handlers';
import { server } from '@/testing/mocks/server';
import { view, screen, userEvent, waitFor } from '@/testing/test-utils';

const manager = fixtureActors.Manager.id;
const NativeRequest = globalThis.Request;
beforeAll(() =>
  vi.stubGlobal(
    'Request',
    class extends NativeRequest {
      constructor(input: RequestInfo | URL, init?: RequestInit) {
        super(input, { ...init, signal: undefined });
      }
    },
  ),
);
afterAll(() => vi.stubGlobal('Request', NativeRequest));
let unmount: (() => void) | undefined;
beforeEach(() => {
  resetMockSession();
  resetAccessFixtures();
  tokenStore.clear();
  sessionStorage.clear();
  useNotifications.setState(useNotifications.getInitialState(), true);
});
afterEach(() => {
  unmount?.();
  tokenStore.clear();
});

const mount = async (path: string, actor = 'owner') => {
  await createHttpSessionPort().signIn({
    email: `${actor}@local`,
    password: 'demo',
  });
  const router = createMemoryRouter(
    [
      {
        path: '/app',
        element: (
          <ProtectedRoute>
            <AppRoot />
          </ProtectedRoute>
        ),
        children: ['users', 'users/new', 'users/:userId'].map((path) => ({
          path,
          element: <UsersRoute />,
        })),
      },
      { path: '/login', element: <LoginRoute /> },
    ],
    { initialEntries: [path] },
  );
  const client = createAppQueryClient();
  unmount = view(
    <QueryClientProvider client={client}>
      <SessionProvider>
        <SessionCacheBoundary />
        <Notifications />
        <RouterProvider router={router} />
      </SessionProvider>
    </QueryClientProvider>,
  ).unmount;

  return { client, router, user: userEvent.setup() };
};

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
        : 'Thông tin chưa hợp lệ. Kiểm tra giá trị bắt buộc và giới hạn ký tự.',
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

test('background detail refetch preserves draft/revision; stale submit is not replayed', async () => {
  const { user, client } = await mount(`/app/users/${manager}?scope=all`);
  await user.click(
    await screen.findByRole('button', { name: 'Chỉnh sửa hồ sơ' }),
  );
  const name = await screen.findByLabelText('Tên hiển thị');
  await user.clear(name);
  await user.type(name, 'Retained draft');
  await user.type(screen.getByLabelText('Lý do chỉnh sửa'), 'Reason');
  mockAccounts[manager].displayName = 'Server changed';
  mockAccess[manager].accessVersion = crypto.randomUUID();
  await act(() =>
    client.invalidateQueries({
      predicate: (query) => query.queryKey.includes('user-account'),
    }),
  );
  expect(name).toHaveValue('Retained draft');
  const write = vi.fn();
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'PUT') write();
  });
  await user.click(screen.getByRole('button', { name: 'Lưu thông tin' }));
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Lưu thông tin' }),
    ).toBeDisabled(),
  );
  expect(
    screen.queryByRole('region', { name: 'Khôi phục tài khoản' }),
  ).not.toBeInTheDocument();
  expect(name).toHaveValue('Retained draft');
  expect(screen.getByRole('button', { name: 'Lưu thông tin' })).toBeDisabled();
  expect(write).not.toHaveBeenCalled();
});

test('unchanged, reason-only, and change-and-revert profile submits send zero writes', async () => {
  const writes = vi.fn();
  server.use(
    http.put(`*/api/v1/users/${manager}`, () => {
      writes();

      return new HttpResponse(null, { status: 500 });
    }),
  );
  const { user } = await mount(`/app/users/${manager}?scope=all`);
  await user.click(
    await screen.findByRole('button', { name: 'Chỉnh sửa hồ sơ' }),
  );
  const name = await screen.findByLabelText('Tên hiển thị');
  await user.type(screen.getByLabelText('Lý do chỉnh sửa'), 'Reason only');
  await user.type(name, 'x');
  await user.keyboard('{Backspace}');
  expect(screen.getByRole('button', { name: 'Lưu thông tin' })).toBeDisabled();
  fireEvent.submit(screen.getByRole('form', { name: 'Chỉnh sửa hồ sơ' }));
  expect(writes).not.toHaveBeenCalled();
});

test('reactivation without readable access remains inactive and reports failure without recovery actions', async () => {
  mockAccounts[manager].isActive = false;
  mockAccess[manager].assignments = [];
  const { user } = await mount(`/app/users/${manager}?scope=all`);
  await user.click(
    await screen.findByRole('button', { name: 'Kích hoạt lại' }),
  );
  const dialog = screen.getByRole('dialog');
  await user.type(within(dialog).getByLabelText('Lý do'), 'Restore');
  await user.click(within(dialog).getByRole('checkbox'));
  await user.click(
    within(dialog).getByRole('button', { name: 'Xác nhận kích hoạt lại' }),
  );
  await waitFor(() =>
    expect(useNotifications.getState().notifications).toHaveLength(1),
  );
  expect(
    screen.queryByRole('link', {
      name: 'Sửa quyền truy cập rồi quay lại tải mới',
    }),
  ).not.toBeInTheDocument();
  expect(mockAccounts[manager].isActive).toBe(false);
});

test('committed profile with failed follow-up read stays committed and blocks further writes', async () => {
  const { user } = await mount(`/app/users/${manager}?scope=all`);
  await user.click(
    await screen.findByRole('button', { name: 'Chỉnh sửa hồ sơ' }),
  );
  const name = await screen.findByLabelText('Tên hiển thị');
  await user.clear(name);
  await user.type(name, 'Committed name');
  await user.type(screen.getByLabelText('Lý do chỉnh sửa'), 'Reason');
  server.use(
    http.get(
      `*/api/v1/users/${manager}`,
      () => new HttpResponse(null, { status: 500 }),
    ),
  );
  await user.click(screen.getByRole('button', { name: 'Lưu thông tin' }));
  await screen.findByText(
    'Không thể xác thực lại dữ liệu và quyền truy cập. Hãy tải lại trước khi tiếp tục.',
  );
  expect(useNotifications.getState().notifications).toMatchObject([
    { type: 'warning' },
  ]);
  expect(useNotifications.getState().queue).toHaveLength(0);
  expect(
    screen.getByRole('heading', { name: 'Committed name', level: 1 }),
  ).toBeVisible();
  expect(mockAccounts[manager].displayName).toBe('Committed name');
});

const ownerCreateReview = async () => {
  const mounted = await mount('/app/users/new?scope=all');
  const { user } = mounted;
  await user.type(
    await screen.findByLabelText('Email đăng nhập'),
    'synthetic@example.test',
  );
  await user.type(screen.getByLabelText('Tên hiển thị'), 'Synthetic owner');
  await user.type(
    screen.getByLabelText('Mật khẩu ban đầu'),
    'Synthetic-New-123!',
  );
  await user.type(
    screen.getByLabelText('Xác nhận mật khẩu'),
    'Synthetic-New-123!',
  );
  await user.click(screen.getByRole('button', { name: 'Tiếp tục' }));
  await user.click(screen.getByRole('radio', { name: 'Owner toàn hệ thống' }));
  await user.click(screen.getByRole('button', { name: 'Tiếp tục' }));
  await user.type(
    screen.getByLabelText('Lý do tạo tài khoản'),
    'Synthetic onboarding',
  );

  return mounted;
};

test('successful account creation emits one shared success notification and keeps credentials out of feedback', async () => {
  const { user, router, client } = await ownerCreateReview();
  await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
  await waitFor(() =>
    expect(router.state.location.pathname).toMatch(/\/app\/users\/[\da-f-]+$/),
  );
  expect(useNotifications.getState().notifications).toMatchObject([
    { type: 'success', title: 'Đã lưu thay đổi.' },
  ]);
  expect(useNotifications.getState().queue).toHaveLength(0);
  expect(
    JSON.stringify(useNotifications.getState().notifications),
  ).not.toContain('Synthetic-New-123!');
  expect(client.getMutationCache().getAll()).toHaveLength(0);
});

test('duplicate onboarding returns to login field, retains profile, and keeps credentials out of cache', async () => {
  server.use(
    http.post('*/api/v1/users', () =>
      HttpResponse.json({ code: 'duplicate_resource' }, { status: 409 }),
    ),
  );
  const { user, client } = await ownerCreateReview();
  await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
  await waitFor(() =>
    expect(screen.getByLabelText('Email đăng nhập')).toHaveAttribute(
      'aria-invalid',
      'true',
    ),
  );
  expect(screen.getByLabelText('Email đăng nhập')).toHaveValue(
    'synthetic@example.test',
  );
  expect(screen.getAllByText('Email đăng nhập đã tồn tại.')).toHaveLength(1);
  expect(useNotifications.getState().notifications).toMatchObject([
    { type: 'error' },
  ]);
  expect(client.getMutationCache().getAll()).toHaveLength(0);
  expect(
    JSON.stringify(
      client
        .getQueryCache()
        .getAll()
        .map((query) => query.state.data),
    ),
  ).not.toContain('Synthetic-New-123!');
});

test('unknown create outcome keeps persistent verification and blocks replay', async () => {
  const writes = vi.fn();
  server.use(
    http.post('*/api/v1/users', () => {
      writes();

      return HttpResponse.error();
    }),
  );
  const { user } = await ownerCreateReview();
  await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
  await screen.findByText(/Kết quả tạo tài khoản chưa xác định/);
  expect(screen.getByRole('button', { name: 'Tạo tài khoản' })).toBeDisabled();
  expect(
    screen.getByRole('link', {
      name: 'Kiểm tra tài khoản bằng email (tab mới)',
    }),
  ).toHaveAttribute('target', '_blank');
  expect(
    screen.queryByRole('button', { name: 'Đã kiểm tra, chuẩn bị lần tạo mới' }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
  expect(writes).toHaveBeenCalledTimes(1);
});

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
  await user.click(screen.getByRole('button', { name: 'Hủy' }));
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
  mockAccess[fixtureActors.Delegate.id].assignments = [];
  const { user, client, router } = await mount(
    '/app/users?scope=all',
    'delegate',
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
  await user.click(screen.getByRole('button', { name: 'Hủy' }));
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

const staffCreateReview = async () => {
  const mounted = await mount('/app/users/new?scope=all');
  const { user } = mounted;
  await user.type(
    await screen.findByLabelText('Email đăng nhập'),
    'staff-redesign@example.test',
  );
  await user.type(screen.getByLabelText('Tên hiển thị'), 'Nhân viên vận hành');
  await user.type(
    screen.getByLabelText('Mật khẩu ban đầu'),
    'Synthetic-New-123!',
  );
  await user.type(
    screen.getByLabelText('Xác nhận mật khẩu'),
    'Synthetic-New-123!',
  );
  await user.click(screen.getByRole('button', { name: 'Tiếp tục' }));
  await user.click(screen.getByRole('button', { name: 'Thêm khu trọ' }));
  await user.click(screen.getByLabelText('Khu trọ 1', { exact: true }));
  await user.click(
    await screen.findByRole('button', { name: /A · Khu trọ An Bình/ }),
  );
  const role = screen.getByLabelText('Vai trò tại khu trọ 1');
  await waitFor(() => expect(role).toBeEnabled());
  await user.click(role);
  await user.click(screen.getByRole('option', { name: 'Manager' }));
  await user.click(screen.getByRole('button', { name: 'Tiếp tục' }));
  await user.type(
    screen.getByLabelText('Lý do tạo tài khoản'),
    'Phân công vận hành',
  );

  return mounted;
};

test('validation starts on Continue, revalidates corrections, and visibility never submits', async () => {
  const writes = vi.fn();
  server.use(
    http.post('*/api/v1/users', () => {
      writes();

      return HttpResponse.error();
    }),
  );
  const { user } = await mount('/app/users/new?scope=all');
  const email = await screen.findByLabelText('Email đăng nhập');
  await user.type(email, 'invalid');
  await user.tab();
  expect(screen.getByLabelText('Tên hiển thị')).toHaveFocus();
  expect(email).not.toHaveAttribute('aria-invalid', 'true');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Tiếp tục' }));
  expect(email).toHaveFocus();
  expect(email).toHaveAttribute('aria-invalid', 'true');
  await user.clear(email);
  await user.type(email, 'valid@example.test');
  expect(email).not.toHaveAttribute('aria-invalid', 'true');
  await user.clear(email);
  expect(email).toHaveAttribute('aria-invalid', 'true');
  await user.type(email, 'valid@example.test');
  expect(email).not.toHaveAttribute('aria-invalid', 'true');
  await user.type(screen.getByLabelText('Tên hiển thị'), 'Synthetic staff');
  const password = screen.getByLabelText('Mật khẩu ban đầu');
  expect(password).toBeRequired();
  expect(password).toHaveAttribute('name', 'credentials.initialPassword');
  expect(password).toHaveAttribute('autocomplete', 'new-password');
  await user.type(password, 'Synthetic-New-123!');
  await user.click(
    screen.getByRole('button', { name: 'Hiện mật khẩu ban đầu' }),
  );
  expect(password).toHaveAttribute('type', 'text');
  await user.click(screen.getByRole('button', { name: 'Ẩn mật khẩu ban đầu' }));
  expect(password).toHaveAttribute('type', 'password');
  const confirmation = screen.getByLabelText('Xác nhận mật khẩu');
  expect(confirmation).toBeRequired();
  expect(confirmation).toHaveAttribute('name', 'confirmation');
  await user.type(confirmation, 'Synthetic-New-123!');
  expect(confirmation).not.toHaveAttribute('aria-invalid', 'true');
  await user.type(password, 'changed');
  expect(confirmation).toHaveAttribute('aria-invalid', 'true');
  expect(password).toHaveFocus();
  await user.clear(confirmation);
  await user.type(confirmation, 'Synthetic-New-123!changed');
  expect(confirmation).not.toHaveAttribute('aria-invalid', 'true');
  expect(writes).not.toHaveBeenCalled();
});

test('reason validation waits for Submit and continues revalidating after correction', async () => {
  const { user } = await staffCreateReview();
  const writes = vi.fn();
  server.use(
    http.post('*/api/v1/users', () => {
      writes();

      return HttpResponse.error();
    }),
  );
  const reason = screen.getByLabelText('Lý do tạo tài khoản');
  await user.clear(reason);
  await user.tab();
  expect(reason).not.toHaveAttribute('aria-invalid', 'true');
  await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
  expect(reason).toHaveAttribute('aria-invalid', 'true');
  expect(reason).toHaveFocus();
  await user.type(reason, 'Synthetic reason');
  expect(reason).not.toHaveAttribute('aria-invalid', 'true');
  await user.clear(reason);
  expect(reason).toHaveAttribute('aria-invalid', 'true');
  expect(writes).not.toHaveBeenCalled();
});

test('indexed assignment rejection returns to the retained row and focuses its role', async () => {
  const { user } = await staffCreateReview();
  server.use(
    http.post('*/api/v1/users', () =>
      HttpResponse.json(
        {
          errors: {
            'Access.Assignments[0].RoleId': ['Synthetic role rejected'],
          },
        },
        { status: 400 },
      ),
    ),
  );
  await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
  const role = await screen.findByLabelText('Vai trò tại khu trọ 1');
  await waitFor(() => expect(role).toHaveFocus());
  expect(role).toHaveAttribute('aria-invalid', 'true');
  expect(role).toHaveAccessibleDescription('Synthetic role rejected');
  expect(role).toHaveTextContent('Manager');
});

test('role preflight read failure keeps secrets and permits explicit retry without a false unknown outcome', async () => {
  const { user } = await staffCreateReview();
  const writes = vi.fn();
  server.use(
    http.get('*/api/v1/properties/:propertyId/roles', () =>
      HttpResponse.error(),
    ),
    http.post('*/api/v1/users', () => {
      writes();

      return HttpResponse.error();
    }),
  );
  await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
  await screen.findByText('Chưa gửi yêu cầu tạo tài khoản');
  expect(
    screen.queryByText('Kết quả tạo tài khoản chưa xác định'),
  ).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Tạo tài khoản' })).toBeEnabled();
  await user.click(screen.getByRole('button', { name: 'Sửa tài khoản' }));
  expect(screen.getByLabelText('Mật khẩu ban đầu')).toHaveValue(
    'Synthetic-New-123!',
  );
  expect(writes).not.toHaveBeenCalled();
});

test('Owner switches preserve property drafts and review edits return directly to confirmation', async () => {
  const { user } = await staffCreateReview();
  await user.click(screen.getByRole('button', { name: 'Sửa quyền truy cập' }));
  await user.click(screen.getByRole('radio', { name: 'Owner toàn hệ thống' }));
  await user.click(screen.getByRole('radio', { name: 'Theo khu trọ' }));
  await waitFor(() =>
    expect(screen.getByLabelText('Vai trò tại khu trọ 1')).toHaveTextContent(
      'Manager',
    ),
  );
  await user.click(screen.getByRole('button', { name: 'Trở lại xác nhận' }));
  expect(
    screen.getByRole('heading', { name: 'Xác nhận tài khoản mới' }),
  ).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Sửa tài khoản' }));
  await user.clear(screen.getByLabelText('Tên hiển thị'));
  await user.type(screen.getByLabelText('Tên hiển thị'), 'Tên đã sửa');
  await user.click(screen.getByRole('button', { name: 'Trở lại xác nhận' }));
  expect(screen.getByText('Tên đã sửa')).toBeVisible();
  await user.click(screen.getByText(/Xem quyền từ vai trò/));
  expect(
    screen.getByRole('heading', { name: 'Hóa đơn', level: 4 }),
  ).toBeVisible();
});

test('a changed role at final preflight requires renewed permission review before any POST', async () => {
  const { user } = await staffCreateReview();
  const role = mockRoles.find((item) => item.id === fixtureIds.managerRole)!;
  role.version = crypto.randomUUID();
  role.capabilities = [...role.capabilities, 'payment.record'];
  const writes = vi.fn();
  server.use(
    http.post('*/api/v1/users', () => {
      writes();

      return HttpResponse.error();
    }),
  );
  await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
  await screen.findByRole('button', { name: 'Xác nhận quyền vai trò mới' });
  expect(writes).not.toHaveBeenCalled();
  await user.click(
    screen.getByRole('button', { name: 'Xác nhận quyền vai trò mới' }),
  );
  await user.click(screen.getByRole('button', { name: 'Tiếp tục' }));
  expect(screen.getByText('7 quyền hiệu lực tại khu trọ')).toBeVisible();
});

test('Owner submission excludes retained property assignments from the request', async () => {
  const { user } = await staffCreateReview();
  await user.click(screen.getByRole('button', { name: 'Sửa quyền truy cập' }));
  await user.click(screen.getByRole('radio', { name: 'Owner toàn hệ thống' }));
  await user.click(screen.getByRole('button', { name: 'Trở lại xác nhận' }));
  const payloads: any[] = [];
  server.use(
    http.post('*/api/v1/users', async ({ request }) => {
      payloads.push(await request.json());

      return HttpResponse.json({ code: 'duplicate_resource' }, { status: 409 });
    }),
  );
  await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
  await waitFor(() => expect(payloads).toHaveLength(1));
  expect(payloads[0].access).toEqual({ isGlobalOwner: true, assignments: [] });
  expect(payloads[0]).not.toHaveProperty('draftId');
});

test('creation cooldown clears submitted secrets, allows draft correction, and never auto-replays', async () => {
  const { user } = await ownerCreateReview();
  const writes = vi.fn();
  server.use(
    http.post('*/api/v1/users', () => {
      writes();

      return HttpResponse.json(
        {},
        { status: 429, headers: { 'Retry-After': '1' } },
      );
    }),
  );
  await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Tạo tài khoản' }),
    ).toBeDisabled(),
  );
  await user.click(screen.getByRole('button', { name: 'Sửa tài khoản' }));
  expect(screen.getByLabelText('Mật khẩu ban đầu')).toHaveValue('');
  await user.type(
    screen.getByLabelText('Mật khẩu ban đầu'),
    'Synthetic-New-123!',
  );
  await user.type(
    screen.getByLabelText('Xác nhận mật khẩu'),
    'Synthetic-New-123!',
  );
  await waitFor(
    () =>
      expect(
        screen.getByRole('button', { name: 'Trở lại xác nhận' }),
      ).toBeEnabled(),
    { timeout: 3000 },
  );
  expect(writes).toHaveBeenCalledTimes(1);
});

test('cancel uses the shared discard guard and preserves the account draft when staying', async () => {
  const { user, router } = await mount('/app/users/new?scope=all');
  const email = await screen.findByLabelText('Email đăng nhập');
  await user.type(email, 'retained@example.test');
  await user.click(screen.getByRole('button', { name: 'Hủy' }));
  await screen.findByRole('alertdialog');
  await user.click(screen.getByRole('button', { name: 'Ở lại' }));
  expect(email).toHaveValue('retained@example.test');
  await user.click(screen.getByRole('button', { name: 'Hủy' }));
  await user.click(screen.getByRole('button', { name: 'Bỏ thay đổi' }));
  await waitFor(() =>
    expect(router.state.location.pathname).toBe('/app/users'),
  );
});

test('failed role loading focuses an available status target and can recover without losing the assignment', async () => {
  const { user, client } = await staffCreateReview();
  await user.click(screen.getByRole('button', { name: 'Sửa quyền truy cập' }));
  server.use(
    http.get('*/api/v1/properties/:propertyId/roles', () =>
      HttpResponse.error(),
    ),
  );
  await act(() =>
    client.invalidateQueries({
      predicate: (query) => query.queryKey.includes('onboarding-roles'),
    }),
  );
  await screen.findByRole('button', { name: 'Tải lại vai trò' });
  await user.click(screen.getByRole('button', { name: 'Trở lại xác nhận' }));
  expect(
    screen.getByRole('group', { name: 'Trạng thái vai trò khu trọ 1' }),
  ).toHaveFocus();
  server.resetHandlers();
  await user.click(screen.getByRole('button', { name: 'Tải lại vai trò' }));
  await waitFor(() =>
    expect(screen.getByLabelText('Vai trò tại khu trọ 1')).toBeEnabled(),
  );
  await user.click(screen.getByRole('button', { name: 'Trở lại xác nhận' }));
  expect(
    screen.getByRole('heading', { name: 'Xác nhận tài khoản mới' }),
  ).toBeVisible();
});

test('embedded access uses shared permission sections and preserves its draft through Owner toggles', async () => {
  const { user } = await mount(`/app/users/${manager}?scope=all&tab=access`);
  const owner = await screen.findByRole('checkbox', {
    name: 'Owner toàn hệ thống',
  });
  await waitFor(() => expect(owner).toBeEnabled());
  const first = screen.getByRole('group', { name: 'Khu trọ 1' });
  await user.click(within(first).getByText('Quyền bổ sung (0)'));
  await user.click(
    within(first).getByRole('checkbox', { name: /tenant\.manage/ }),
  );
  expect(
    within(first).getByText('Từ vai trò: 6 · Bổ sung: 1 · Hiệu lực: 7'),
  ).toBeVisible();
  await user.click(owner);
  await user.click(owner);
  const restored = screen.getByRole('group', { name: 'Khu trọ 1' });
  await user.click(within(restored).getByText('Quyền bổ sung (1)'));
  expect(
    within(restored).getByRole('checkbox', { name: /tenant\.manage/ }),
  ).toBeChecked();
  expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeEnabled();
});
