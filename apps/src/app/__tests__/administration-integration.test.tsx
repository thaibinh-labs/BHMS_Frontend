import { act, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';

import { CatalogGuard } from '@/app/routes/app/administration-route';
import AuditDetailPage from '@/app/routes/app/audit/detail';
import AuditLayout from '@/app/routes/app/audit/layout';
import AuditListPage from '@/app/routes/app/audit/list';
import AppRoot from '@/app/routes/app/root';
import UserCreatePage from '@/app/routes/app/users/create';
import UserDetailPage from '@/app/routes/app/users/detail';
import UserListPage from '@/app/routes/app/users/list';
import { fixtureActors } from '@/lib/session/fixture-actors';
import { createHttpSessionPort } from '@/lib/session/http-session-port';
import { tokenStore } from '@/lib/session/token-store';
import {
  fixtureIds,
  mockAccess,
  mockAccounts,
  resetAccessFixtures,
} from '@/testing/mocks/access-fixtures';
import { resetMockSession } from '@/testing/mocks/handlers';
import { server } from '@/testing/mocks/server';
import { render, screen, userEvent, waitFor } from '@/testing/test-utils';

const P = fixtureIds.propertyA;
let unmountCurrent: (() => void) | undefined;

beforeEach(() => {
  resetMockSession();
  resetAccessFixtures();
  tokenStore.clear();
  sessionStorage.clear();
});

afterEach(() => {
  unmountCurrent?.();
  tokenStore.clear();
});

const mount = async (path: string, account = 'owner') => {
  await createHttpSessionPort().signIn({
    email: `${account}@local`,
    password: 'demo',
  });
  const router = createMemoryRouter(
    [
      {
        path: '/app',
        element: <AppRoot />,
        children: [
          {
            element: <CatalogGuard routeId="users" />,
            children: [
              { path: 'users', element: <UserListPage /> },
              { path: 'users/new', element: <UserCreatePage /> },
              { path: 'users/:userId', element: <UserDetailPage /> },
            ],
          },
          {
            element: <CatalogGuard routeId="audit" />,
            children: [
              {
                element: <AuditLayout />,
                children: [
                  { path: 'audit', element: <AuditListPage /> },
                  { path: 'audit/:eventId', element: <AuditDetailPage /> },
                ],
              },
            ],
          },
        ],
      },
    ],
    { initialEntries: [path] },
  );
  unmountCurrent = render(<RouterProvider router={router} />).unmount;

  return { router, user: userEvent.setup() };
};

test.each(['users', 'users/new', `users/${fixtureActors.Manager.id}`])(
  'global %s ignores Property failures and normalizes scope while preserving the remembered Property',
  async (path) => {
    const properties = vi.fn();
    const accounts = vi.fn();
    server.use(
      http.get('*/api/v1/properties', () => {
        properties();

        return new HttpResponse(null, { status: 500 });
      }),
      http.get('*/api/v1/users', () => {
        accounts();

        return new HttpResponse(null, { status: 500 });
      }),
    );
    sessionStorage.setItem(`bhms.property.${fixtureActors.Owner.id}`, P);
    const { router } = await mount(`/app/${path}?propertyId=invalid&q=keep`);
    await screen.findByRole('heading', {
      name:
        path === 'users/new'
          ? 'Thiết lập tài khoản'
          : path === 'users'
            ? 'Người dùng'
            : 'Thông tin người dùng',
    });
    await waitFor(() =>
      expect(router.state.location.search).toBe('?q=keep&scope=all'),
    );
    expect(
      screen.getByLabelText('Phạm vi: Quản trị toàn hệ thống'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('combobox', { name: /Phạm vi khu trọ:/ }),
    ).not.toBeInTheDocument();
    expect(properties).not.toHaveBeenCalled();
    if (path === 'users')
      await waitFor(() => expect(accounts).toHaveBeenCalled());
    else expect(accounts).not.toHaveBeenCalled();
  },
);

test.each(['users', 'users/new', `users/${fixtureActors.Manager.id}`])(
  'a Property member cannot open global %s',
  async (path) => {
    await mount(`/app/${path}?propertyId=${P}`, 'manager');
    await screen.findByText('Không có quyền truy cập');
    expect(
      screen.queryByText('Quản lý người dùng đang được hoàn thiện'),
    ).not.toBeInTheDocument();
    expect(
      within(
        screen.getByRole('navigation', { name: 'Điều hướng chính' }),
      ).queryByRole('link', { name: 'Người dùng' }),
    ).not.toBeInTheDocument();
  },
);

test('a Manager sees Property Audit but no account administration', async () => {
  await mount(`/app/audit?propertyId=${P}`, 'manager');
  await screen.findByRole('form', { name: 'Bộ lọc nhật ký' });
  const navigation = screen.getByRole('navigation', {
    name: 'Điều hướng chính',
  });
  expect(
    within(navigation).queryByRole('link', { name: 'Người dùng' }),
  ).not.toBeInTheDocument();
  expect(
    within(navigation).getByRole('link', { name: 'Nhật ký' }),
  ).toBeInTheDocument();
});

test('authorized Audit history requests the selected scope', async () => {
  const auditRequests = vi.fn();
  server.use(
    http.get('*/api/v1/audit-events', ({ request }) => {
      auditRequests(new URL(request.url).searchParams.get('PropertyId'));

      return HttpResponse.json({
        items: [],
        hasMore: false,
        nextCursor: null,
        effectiveFromUtc: null,
        effectiveToUtc: '2026-10-22T12:00:00Z',
      });
    }),
  );
  const { router } = await mount('/app/audit?scope=all');
  await waitFor(() => expect(auditRequests).toHaveBeenCalledWith(null));
  await act(() => router.navigate(`/app/audit?propertyId=${P}`));
  await waitFor(() => expect(auditRequests).toHaveBeenCalledWith(P));
  await waitFor(() =>
    expect(
      screen.getByRole('combobox', { name: /Phạm vi khu trọ:/ }),
    ).toHaveTextContent('An Bình'),
  );
  expect(auditRequests).toHaveBeenCalledTimes(2);
});

test('empty Property discovery does not block global Users but gives contextual administration an empty state', async () => {
  mockAccess[fixtureActors.Manager.id].assignments = [];
  await mount('/app/audit', 'manager');
  await screen.findByText('Chưa có khu trọ được phân quyền');
  unmountCurrent?.();
  await mount('/app/users');
  const usersTable = await screen.findByRole('table', {
    name: 'Danh sách tài khoản',
  });
  const ownerLink = within(usersTable).getByRole('link', {
    name: /Chủ hệ thống.*Owner toàn hệ thống/,
  });
  const ownerDescription = within(ownerLink).getByText('Owner toàn hệ thống');
  const ownerName = within(ownerLink).getByText('Chủ hệ thống', {
    exact: true,
  });
  expect(ownerName).toHaveClass(
    'group-hover:underline',
    'group-focus-visible:underline',
  );
  expect(ownerDescription).not.toHaveClass(
    'group-hover:underline',
    'group-focus-visible:underline',
  );
});

test('inactive mock session cannot authenticate into administration', async () => {
  mockAccounts[fixtureActors.Owner.id].isActive = false;
  await expect(
    createHttpSessionPort().signIn({ email: 'owner@local', password: 'demo' }),
  ).rejects.toMatchObject({ status: 401 });
});

test('after an access save, the account profile saves with the new revision', async () => {
  const manager = fixtureActors.Manager.id;
  const { router, user } = await mount(
    `/app/users/${manager}?scope=all&tab=access`,
  );
  const owner = await screen.findByRole('checkbox', {
    name: 'Owner toàn hệ thống',
  });
  await waitFor(() => expect(owner).toBeEnabled());
  await user.click(screen.getByRole('button', { name: 'Gỡ khu trọ 2' }));
  await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
  await user.click(await screen.findByRole('button', { name: 'Xác nhận' }));
  await screen.findByText('Đã lưu thay đổi.');
  const committed = mockAccess[manager].accessVersion;

  let sent: unknown;
  server.use(
    http.put(`*/api/v1/users/${manager}`, async ({ request }) => {
      sent = await request.json();

      return HttpResponse.json(mockAccounts[manager]);
    }),
  );
  await act(() => router.navigate(`/app/users/${manager}?scope=all`));
  await user.click(
    await screen.findByRole('button', { name: 'Chỉnh sửa hồ sơ' }),
  );
  const name = await screen.findByLabelText('Tên hiển thị');
  await user.clear(name);
  await user.type(name, 'Profile after access');
  await user.type(screen.getByLabelText('Lý do chỉnh sửa'), 'Reason');
  await user.click(screen.getByRole('button', { name: 'Lưu thông tin' }));

  await waitFor(() => expect(sent).toMatchObject({ accessVersion: committed }));
});
