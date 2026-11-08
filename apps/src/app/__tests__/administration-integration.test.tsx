import { act, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';

import AccessRoute from '@/app/routes/app/access';
import AuditRoute from '@/app/routes/app/audit';
import AuditLayout from '@/app/routes/app/audit-layout';
import AppRoot from '@/app/routes/app/root';
import UsersRoute from '@/app/routes/app/users';
import { accessDetailHref } from '@/features/access/lib/access-navigation';
import { fixtureActors } from '@/lib/session/fixture-actors';
import { createHttpSessionPort } from '@/lib/session/http-session-port';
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
import { render, screen, userEvent, waitFor } from '@/testing/test-utils';

const P = fixtureIds.propertyA;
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
          ...['users', 'users/new', 'users/:userId'].map((path) => ({
            path,
            element: <UsersRoute />,
          })),
          ...[
            'access',
            'access/users/:userId',
            'access/members/:userId',
            'access/roles/:roleId',
          ].map((path) => ({ path, element: <AccessRoute /> })),
          {
            element: <AuditLayout />,
            children: [
              { path: 'audit', element: <AuditRoute /> },
              { path: 'audit/:eventId', element: <AuditRoute /> },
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
    expect(screen.getByRole('link', { name: 'Phân quyền' })).toHaveAttribute(
      'href',
      `/app/access?propertyId=${P}`,
    );
    expect(properties).not.toHaveBeenCalled();
    if (path === 'users')
      await waitFor(() => expect(accounts).toHaveBeenCalled());
    else expect(accounts).not.toHaveBeenCalled();
  },
);

test.each(['users', 'users/new', `users/${fixtureActors.Manager.id}`])(
  'delegated account cannot open global %s even with Property user-management authority',
  async (path) => {
    await mount(`/app/${path}?propertyId=${P}`, 'delegate');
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

test.each([
  ['access.users.manage', true, false, 'Danh sách thành viên'],
  ['access.roles.manage', true, false, 'Danh sách vai trò'],
  ['audit.read', false, true, null],
] as const)(
  'Property authority %s exposes only relevant administration modules',
  async (capability, accessVisible, auditVisible, table) => {
    const delegate = fixtureActors.Delegate.id;
    mockRoles.find((role) => role.id === fixtureIds.managerRole)!.capabilities =
      ['property.read'];
    mockAccess[delegate].assignments[0].extraCapabilities = [capability];
    const { router } = await mount(
      `/app/${auditVisible ? 'audit' : 'access'}?propertyId=${P}`,
      'delegate',
    );
    if (table) await screen.findByRole('table', { name: table });
    else await screen.findByRole('form', { name: 'Bộ lọc nhật ký' });
    expect(
      within(
        screen.getByRole('navigation', { name: 'Điều hướng chính' }),
      ).queryByRole('link', { name: 'Người dùng' }),
    ).not.toBeInTheDocument();
    expect(
      Boolean(
        within(
          screen.getByRole('navigation', { name: 'Điều hướng chính' }),
        ).queryByRole('link', { name: 'Phân quyền' }),
      ),
    ).toBe(accessVisible);
    expect(
      Boolean(
        within(
          screen.getByRole('navigation', { name: 'Điều hướng chính' }),
        ).queryByRole('link', { name: 'Nhật ký' }),
      ),
    ).toBe(auditVisible);
    await act(() =>
      router.navigate(
        `/app/${auditVisible ? 'access' : 'audit'}?propertyId=${P}`,
      ),
    );
    await screen.findByText('Không có quyền truy cập');
  },
);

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
  mockAccess[fixtureActors.Delegate.id].assignments = [];
  const { router } = await mount('/app/audit', 'delegate');
  await screen.findByText('Chưa có khu trọ được phân quyền');
  await act(() => router.navigate('/app/access'));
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

test('returning from an existing Access detail retains list state', async () => {
  const { router, user } = await mount(
    '/app/access?scope=all&tab=roles&q=Manager&page=1',
  );
  await screen.findByRole('table', { name: 'Danh sách vai trò' });
  await user.click(screen.getByRole('link', { name: 'Xem vai trò Manager' }));
  expect(await screen.findByLabelText('Tên vai trò')).toHaveValue('Manager');
  await user.click(screen.getByRole('link', { name: 'Quay lại danh sách' }));
  await waitFor(() =>
    expect(router.state.location.search).toBe(
      '?scope=all&tab=roles&q=Manager&page=1',
    ),
  );
});

test('successful Property role creation preserves its list return context', async () => {
  const listSearch = `propertyId=${P}&tab=roles&q=lookup&page=2`;
  const { router, user } = await mount(
    accessDetailHref('/app/access/roles/new', `?propertyId=${P}`, listSearch),
    'delegate',
  );
  await user.type(
    await screen.findByLabelText('Tên vai trò'),
    'New lookup role',
  );
  await user.click(screen.getByRole('button', { name: 'Tạo vai trò' }));
  await waitFor(() =>
    expect(router.state.location.pathname).not.toContain('/new'),
  );
  await waitFor(
    () =>
      expect(screen.getByLabelText('Tên vai trò')).toHaveAttribute('readonly'),
    { timeout: 5000 },
  );
  await user.click(
    await screen.findByRole('link', { name: 'Quay lại danh sách' }),
  );
  await waitFor(() =>
    expect(router.state.location.search).toBe(`?${listSearch}`),
  );
});

test('T9: after an Access save, the cached Users profile saves with the new revision', async () => {
  const manager = fixtureActors.Manager.id;
  const { router, user } = await mount(`/app/users/${manager}?scope=all`);
  await screen.findByRole('button', { name: 'Chỉnh sửa hồ sơ' });

  await act(() => router.navigate(`/app/access/users/${manager}?scope=all`));
  const owner = await screen.findByRole('checkbox', {
    name: 'Owner toàn hệ thống',
  });
  await waitFor(() => expect(owner).toBeEnabled());
  const first = screen.getByRole('group', { name: /^Khu trọ 1/ });
  await user.click(within(first).getByText(/^Quyền bổ sung \(\d+\)$/));
  await user.click(
    within(first).getByRole('checkbox', { name: /tenant\.manage/ }),
  );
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
