// Shared setup for the Users page tests. Vitest loads modules per test file, so
// importing this registers the hooks below for that file only.
import { QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router';

import { CatalogGuard } from '@/app/routes/app/administration-route';
import AppRoot from '@/app/routes/app/root';
import UserCreatePage from '@/app/routes/app/users/create';
import UserDetailPage from '@/app/routes/app/users/detail';
import UserListPage from '@/app/routes/app/users/list';
import LoginRoute from '@/app/routes/auth/login';
import { Notifications, useNotifications } from '@/components/ui/notifications';
import { ProtectedRoute } from '@/lib/auth';
import { createAppQueryClient } from '@/lib/react-query';
import { fixtureActors } from '@/lib/session/fixture-actors';
import { createHttpSessionPort } from '@/lib/session/http-session-port';
import { SessionCacheBoundary } from '@/lib/session/session-cache-boundary';
import { SessionProvider } from '@/lib/session/session-provider';
import { tokenStore } from '@/lib/session/token-store';
import { resetAccessFixtures } from '@/testing/mocks/access-fixtures';
import { resetMockSession } from '@/testing/mocks/handlers';
import { view, screen, userEvent, waitFor } from '@/testing/test-utils';

import { setupWorkflowTests } from './workflow-setup';

export const manager = fixtureActors.Manager.id;

export let unmount: (() => void) | undefined;

setupWorkflowTests('users');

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

export const mount = async (path: string, actor = 'owner') => {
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
        children: [
          {
            element: <CatalogGuard routeId="users" />,
            children: [
              { path: 'users', element: <UserListPage /> },
              { path: 'users/new', element: <UserCreatePage /> },
              { path: 'users/:userId', element: <UserDetailPage /> },
            ],
          },
        ],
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

export const ownerCreateReview = async () => {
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

export const staffCreateReview = async () => {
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
  await user.click(screen.getByRole('option', { name: 'Quản lý' }));
  await user.click(screen.getByRole('button', { name: 'Tiếp tục' }));
  await user.type(
    screen.getByLabelText('Lý do tạo tài khoản'),
    'Phân công vận hành',
  );

  return mounted;
};
