import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { act, fireEvent, within } from '@testing-library/react';
import { http, HttpResponse, delay } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';

import AppRoot from '@/app/routes/app/root';
import { useNotifications } from '@/components/ui/notifications';
import { AccessWorkspace } from '@/features/access/components/access-workspace';
import { appI18n } from '@/lib/i18n/instance';
import {
  usePropertyContext,
  type PropertyContextValue,
} from '@/lib/property-context';
import { hierarchyKeys } from '@/lib/query-keys';
import { fixtureActors } from '@/lib/session/fixture-actors';
import { createHttpSessionPort } from '@/lib/session/http-session-port';
import { tokenStore } from '@/lib/session/token-store';
import {
  fixtureIds,
  mockAccess,
  mockAccounts,
  mockPropertyAccess,
  mockRoles,
  resetAccessFixtures,
} from '@/testing/mocks/access-fixtures';
import { resetMockSession } from '@/testing/mocks/handlers';
import { server } from '@/testing/mocks/server';
import { render, screen, userEvent, waitFor } from '@/testing/test-utils';

const { propertyA: P, propertyB: Q, managerRole } = fixtureIds;
const manager = fixtureActors.Manager.id;
let unmountCurrent: (() => void) | undefined;
// JSDOM's AbortSignal is not accepted by Node's Request. This router has no
// loaders; cancellation of the actual HTTP queries remains exercised by Axios.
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

const mount = async (path: string, account = 'owner') => {
  let client!: QueryClient;
  let context!: PropertyContextValue;

  const CaptureClient = () => {
    client = useQueryClient();

    return null;
  };

  const CaptureContext = () => {
    context = usePropertyContext();

    return null;
  };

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
          'access',
          'access/users/:userId',
          'access/members/:userId',
          'access/roles/:roleId',
        ].map((path) => ({
          path,
          element: (
            <>
              <CaptureContext />
              <AccessWorkspace />
            </>
          ),
        })),
      },
    ],
    { initialEntries: [path] },
  );
  unmountCurrent = render(
    <>
      <CaptureClient />
      <RouterProvider router={router} />
    </>,
  ).unmount;

  return { router, user: userEvent.setup(), client, getContext: () => context };
};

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

test('Owner defaults to global discovery and staff with no global grants discovers its first authorized Property', async () => {
  const { router } = await mount('/app/access');
  await screen.findByRole('table', { name: 'Danh sách người dùng' });
  expect(router.state.location.search).toBe('?scope=all');
  unmountCurrent?.();
  const staff = await mount('/app/access', 'delegate');
  await screen.findByRole('table', { name: 'Danh sách thành viên' });
  expect(staff.router.state.location.search).toBe(`?propertyId=${P}`);
  expect(fixtureActors.Delegate.globalCapabilities).toEqual([]);
});

test('access search is URL-backed and exposes clear only while active', async () => {
  const { router, user } = await mount('/app/access?scope=all');
  await screen.findByRole('table', { name: 'Danh sách người dùng' });
  expect(
    screen.queryByRole('button', { name: 'Xóa bộ lọc' }),
  ).not.toBeInTheDocument();

  await user.type(screen.getByLabelText('Tìm tài khoản'), 'admin');
  await waitFor(() =>
    expect(router.state.location.search).toBe('?scope=all&q=admin'),
  );
  expect(
    await screen.findByRole('button', { name: 'Xóa bộ lọc' }),
  ).toBeVisible();

  await user.click(await screen.findByRole('button', { name: 'Xóa bộ lọc' }));
  await waitFor(() => expect(router.state.location.search).toBe('?scope=all'));
  expect(
    screen.queryByRole('button', { name: 'Xóa bộ lọc' }),
  ).not.toBeInTheDocument();
});

test('primary Access user cell and eye action share the scoped detail destination', async () => {
  const { router, user } = await mount('/app/access?scope=all');
  const table = await screen.findByRole('table', {
    name: 'Danh sách người dùng',
  });
  const primary = within(table).getByRole('link', {
    name: /^Quản lý khu trọ/,
  });
  const eyeAction = within(table).getByRole('link', {
    name: 'Xem quyền của Quản lý khu trọ',
  });
  const ownerLink = within(table).getByRole('link', {
    name: /Chủ hệ thống.*Owner toàn hệ thống/,
  });
  const ownerDescription = within(ownerLink).getByText('Owner toàn hệ thống');
  const ownerName = within(ownerLink).getByText('Chủ hệ thống', {
    exact: true,
  });
  const ownerAvatar = within(ownerLink).getByText('CH', { exact: true });

  expect(primary).toHaveAttribute('href', eyeAction.getAttribute('href'));
  expect(ownerName).toHaveClass(
    'group-hover:underline',
    'group-focus-visible:underline',
  );
  expect(ownerDescription).not.toHaveClass(
    'group-hover:underline',
    'group-focus-visible:underline',
  );
  expect(ownerAvatar).not.toHaveClass(
    'group-hover:underline',
    'group-focus-visible:underline',
  );
  await user.click(primary);

  expect(router.state.location.pathname).toBe(`/app/access/users/${manager}`);
  const returnTo = new URLSearchParams(router.state.location.search).get(
    'returnTo',
  );
  expect(returnTo).toBe('/app/access?scope=all');
});

test('explicit URL context wins over remembered choice and invalid IDs are never substituted', async () => {
  sessionStorage.setItem(`bhms.property.${fixtureActors.Owner.id}`, Q);
  const { router } = await mount(`/app/access?propertyId=${P}`);
  await screen.findByRole('table', { name: 'Danh sách thành viên' });
  expect(router.state.location.search).toBe(`?propertyId=${P}`);
  unmountCurrent?.();
  const invalid = await mount('/app/access?propertyId=invalid');
  await screen.findByText('Không tìm thấy dữ liệu');
  expect(invalid.router.state.location.search).toBe('?propertyId=invalid');
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
});

test('revoked remembered scope falls back to server ordering but explicit unauthorized scope is denied', async () => {
  sessionStorage.setItem(`bhms.property.${fixtureActors.Delegate.id}`, Q);
  const { router } = await mount('/app/access', 'delegate');
  await screen.findByRole('table', { name: 'Danh sách thành viên' });
  expect(router.state.location.search).toBe(`?propertyId=${P}`);
  unmountCurrent?.();
  const explicit = await mount(`/app/access?propertyId=${Q}`, 'delegate');
  await screen.findByText('Không tìm thấy dữ liệu');
  expect(explicit.router.state.location.search).toBe(`?propertyId=${Q}`);
});

test('empty authorized discovery has an explicit state', async () => {
  mockAccess[fixtureActors.Delegate.id].assignments = [];
  await mount('/app/access', 'delegate');
  await screen.findByText('Chưa có khu trọ được phân quyền');
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
});

test('global replacement preserves every untouched assignment and loaded revision', async () => {
  const before = structuredClone(mockAccess[manager]);
  const { user } = await mount(`/app/access/users/${manager}?scope=all`);
  const save = await screen.findByRole('button', { name: 'Lưu thay đổi' });
  expect(save).toBeDisabled();
  await waitFor(() =>
    expect(
      screen.getByRole('checkbox', { name: 'Owner toàn hệ thống' }),
    ).toBeEnabled(),
  );
  const assignments = screen.getAllByRole('group', { name: /Khu trọ \d/ });
  await user.click(within(assignments[0]).getByText(/^Quyền bổ sung \(\d+\)$/));
  await user.click(
    within(assignments[0]).getByRole('checkbox', { name: /tenant\.manage/ }),
  );
  let payload: unknown;
  server.use(
    http.put(`*/api/v1/users/${manager}/access`, async ({ request }) => {
      payload = await request.json();

      return HttpResponse.json({
        ...before,
        ...(payload as object),
        accessVersion: crypto.randomUUID(),
      });
    }),
  );
  // T10: before the write, the save validates roles from the editor's cache.
  let roleReads = 0;
  let writing = false;

  const countRoleReads = ({ request }: { request: Request }) => {
    if (request.method === 'PUT') writing = true;
    else if (!writing && new URL(request.url).pathname.endsWith('/roles'))
      roleReads += 1;
  };

  server.events.on('request:start', countRoleReads);
  await user.click(save);
  await user.click(await screen.findByRole('button', { name: 'Xác nhận' }));
  await screen.findByText('Đã lưu thay đổi.');
  server.events.removeListener('request:start', countRoleReads);
  expect(roleReads).toBe(0);
  expect(useNotifications.getState().notifications[0].type).toBe('success');
  expect(payload).toMatchObject({
    accessVersion: before.accessVersion,
    isGlobalOwner: false,
    assignments: [
      { ...before.assignments[0], extraCapabilities: ['tenant.manage'] },
      before.assignments[1],
    ],
  });
});

test('a committed update with failed refresh reports one warning and blocks replay without recovery controls', async () => {
  const { user } = await mount(`/app/access/users/${manager}?scope=all`);
  const save = await screen.findByRole('button', { name: 'Lưu thay đổi' });
  expect(save).toBeDisabled();
  await waitFor(() =>
    expect(
      screen.getByRole('checkbox', { name: 'Owner toàn hệ thống' }),
    ).toBeEnabled(),
  );
  const assignments = screen.getAllByRole('group', { name: /Khu trọ \d/ });
  await user.click(within(assignments[0]).getByText(/^Quyền bổ sung \(\d+\)$/));
  await user.click(
    within(assignments[0]).getByRole('checkbox', { name: /tenant\.manage/ }),
  );
  const readsFail = true;
  server.use(
    http.get(`*/api/v1/users/${manager}/access`, () =>
      readsFail
        ? new HttpResponse(null, { status: 500 })
        : HttpResponse.json(mockAccess[manager]),
    ),
  );
  await user.click(save);
  await user.click(await screen.findByRole('button', { name: 'Xác nhận' }));
  const warning = await within(
    screen.getByRole('region', { name: 'Thông báo' }),
  ).findByRole('alert');
  expect(warning).toHaveTextContent('Đã lưu thay đổi.');
  expect(warning).toHaveTextContent('Không thể xác thực lại dữ liệu');
  expect(useNotifications.getState().notifications).toHaveLength(1);
  expect(useNotifications.getState().notifications[0].type).toBe('warning');
  expect(mockAccess[manager].assignments[0].extraCapabilities).toContain(
    'tenant.manage',
  );
  expect(save).toBeDisabled();
  expect(
    screen.queryByRole('button', { name: 'Tải lại dữ liệu' }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('region', { name: 'Khôi phục dữ liệu' }),
  ).not.toBeInTheDocument();
});

test('role footer disables during save and accepts the successful baseline', async () => {
  const { user } = await mount(
    `/app/access/roles/${fixtureIds.localRole}?propertyId=${P}`,
    'delegate',
  );
  const save = await screen.findByRole('button', { name: 'Lưu thay đổi' });
  await waitFor(() =>
    expect(
      screen.getByRole('checkbox', { name: /tenant\.manage/ }),
    ).toBeEnabled(),
  );
  await user.click(screen.getByRole('checkbox', { name: /tenant\.manage/ }));
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http.put(
      `*/api/v1/properties/${P}/roles/${fixtureIds.localRole}`,
      async ({ request }) => {
        const input = (await request.json()) as { capabilities: string[] };
        await gate;

        return HttpResponse.json({
          ...mockRoles.find((role) => role.id === fixtureIds.localRole)!,
          capabilities: input.capabilities,
        });
      },
    ),
  );
  await user.click(save);
  const pending = screen.getByRole('button', { name: 'Lưu thay đổi' });
  await waitFor(() => expect(pending).toHaveAttribute('aria-busy', 'true'));
  expect(pending).toBeDisabled();
  expect(pending).toHaveAttribute('aria-busy', 'true');
  expect(
    within(pending).queryByRole('img', { name: 'Loading' }),
  ).not.toBeInTheDocument();
  release();
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled(),
  );
});

test('RoleEditor preserves the conflicted draft and blocks replay after notification dismissal', async () => {
  const { user } = await mount(
    `/app/access/roles/${fixtureIds.localRole}?propertyId=${P}`,
    'delegate',
  );
  const save = await screen.findByRole('button', { name: 'Lưu thay đổi' });
  await waitFor(() =>
    expect(
      screen.getByRole('checkbox', { name: /tenant\.manage/ }),
    ).toBeEnabled(),
  );
  const grant = screen.getByRole('checkbox', { name: /tenant\.manage/ });
  await user.click(grant);
  let writes = 0;
  server.use(
    http.put(`*/api/v1/properties/${P}/roles/${fixtureIds.localRole}`, () => {
      writes += 1;

      return HttpResponse.json(
        { code: 'concurrency_conflict' },
        { status: 409 },
      );
    }),
  );
  await user.click(save);
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Dữ liệu đã thay đổi',
  );
  await user.click(screen.getByRole('button', { name: 'Đóng thông báo' }));
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(
    screen.queryByRole('region', { name: 'Khôi phục dữ liệu' }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: 'Tải lại dữ liệu' }),
  ).not.toBeInTheDocument();
  expect(grant).toBeChecked();
  expect(save).toBeDisabled();
  fireEvent.submit(screen.getByRole('form', { name: 'Chỉnh sửa vai trò' }));
  expect(writes).toBe(1);
});

test('delegated member conflict preserves draft and never resubmits without recovery controls', async () => {
  const { user } = await mount(
    `/app/access/members/${manager}?propertyId=${P}`,
    'delegate',
  );
  const save = await screen.findByRole('button', { name: 'Lưu thay đổi' });
  await waitFor(() =>
    expect(
      screen.getByRole('checkbox', { name: /tenant\.manage/ }),
    ).toBeEnabled(),
  );
  const grant = screen.getByRole('checkbox', { name: /tenant\.manage/ });
  await user.click(grant);
  let writes = 0;
  server.use(
    http.put(`*/api/v1/properties/${P}/users/${manager}/access`, () => {
      writes += 1;

      return HttpResponse.json(
        { code: 'concurrency_conflict', title: 'Different server wording' },
        { status: 409 },
      );
    }),
  );
  await user.click(save);
  await screen.findByRole('alert');
  expect(
    screen.queryByRole('region', { name: 'Khôi phục dữ liệu' }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: 'Tải lại dữ liệu' }),
  ).not.toBeInTheDocument();
  expect(grant).toBeChecked();
  expect(save).toBeDisabled();
  await user.click(save);
  expect(writes).toBe(1);
});

test('member removal is an explicit destructive action with a scoped confirmation', async () => {
  const { user } = await mount(
    `/app/access/members/${manager}?propertyId=${P}`,
    'delegate',
  );
  await screen.findByRole('form', { name: 'Phân quyền thành viên' });
  const actions = await screen.findByRole('group', { name: 'Thao tác trang' });
  expect(
    within(
      screen.getByRole('form', { name: 'Phân quyền thành viên' }),
    ).queryByRole('button', { name: 'Gỡ thành viên khỏi khu trọ' }),
  ).not.toBeInTheDocument();
  // JSDOM has no measured width, so secondary page actions use overflow.
  await user.click(
    within(actions).getByRole('button', { name: 'Thêm thao tác trang' }),
  );
  const remove = await screen.findByRole('menuitem', {
    name: 'Gỡ thành viên khỏi khu trọ',
  });
  await waitFor(() =>
    expect(remove).not.toHaveAttribute('aria-disabled', 'true'),
  );
  await user.click(remove);
  const confirmation = await screen.findByRole('alertdialog', {
    name: /Gỡ thành viên khỏi Khu trọ An Bình/,
  });
  // The confirmation names the member, never their raw id.
  expect(confirmation).toHaveTextContent(mockAccounts[manager].displayName);
  expect(confirmation).not.toHaveTextContent(manager);
  await user.click(screen.getByRole('button', { name: 'Xác nhận' }));
  await waitFor(() =>
    expect(
      mockAccess[manager].assignments.some(
        (assignment) => assignment.propertyId === P,
      ),
    ).toBe(false),
  );
  await screen.findByRole('table', { name: 'Danh sách thành viên' });
  expect(
    screen.queryByRole('region', { name: 'Khôi phục dữ liệu' }),
  ).not.toBeInTheDocument();
});

test('dirty navigation and context switching require discard and strip stale detail targets', async () => {
  const { user, router } = await mount(
    `/app/access/users/${manager}?scope=all`,
  );
  const save = await screen.findByRole('button', { name: 'Lưu thay đổi' });
  expect(save).toBeDisabled();
  await waitFor(() =>
    expect(
      screen.getByRole('checkbox', { name: 'Owner toàn hệ thống' }),
    ).toBeEnabled(),
  );
  await user.click(screen.getAllByText(/^Quyền bổ sung \(\d+\)$/)[0]);
  await user.click(
    screen.getAllByRole('checkbox', { name: /tenant\.manage/ })[0],
  );
  await user.click(screen.getByRole('link', { name: 'Quay lại danh sách' }));
  await screen.findByRole('alertdialog');
  await user.click(screen.getByRole('button', { name: 'Ở lại' }));
  expect(router.state.location.pathname).toBe(`/app/access/users/${manager}`);
  await user.click(screen.getByRole('combobox', { name: /Phạm vi khu trọ:/ }));
  await user.click(
    await screen.findByRole('option', { name: 'A · Khu trọ An Bình' }),
  );
  await screen.findByRole('alertdialog');
  await user.click(screen.getByRole('button', { name: 'Bỏ thay đổi' }));
  await screen.findByRole('table', { name: 'Danh sách thành viên' });
  expect(router.state.location.pathname).toBe('/app/access');
  expect(router.state.location.search).toBe(`?propertyId=${P}`);
});

test('delegates create a local role without requesting the Owner capability catalog', async () => {
  let catalog = 0;
  server.use(
    http.get('*/api/v1/access/capabilities', () => {
      catalog++;

      return HttpResponse.json([], { status: 403 });
    }),
  );
  const { user, router } = await mount(
    `/app/access/roles/new?propertyId=${P}`,
    'delegate',
  );
  const save = await screen.findByRole('button', { name: 'Tạo vai trò' });
  await waitFor(() => expect(save).toBeEnabled());
  await user.type(screen.getByLabelText('Tên vai trò'), 'Vai trò kiểm thử');
  await user.click(screen.getByRole('checkbox', { name: /property\.read/ }));
  await user.click(save);
  await waitFor(() =>
    expect(router.state.location.pathname).toMatch(
      /\/access\/roles\/[a-f\d-]+$/,
    ),
  );
  expect(
    mockRoles.find((role) => role.name === 'Vai trò kiểm thử'),
  ).toMatchObject({ propertyId: P, capabilities: ['property.read'] });
  expect(catalog).toBe(0);
});

test('self access and shared roles in Property context remain read-only', async () => {
  await mount(
    `/app/access/members/${fixtureActors.Delegate.id}?propertyId=${P}`,
    'delegate',
  );
  await screen.findByText('Bạn không thể thay đổi quyền của chính mình.');
  expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
  unmountCurrent?.();
  await mount(`/app/access/roles/${managerRole}?propertyId=${P}`, 'delegate');
  await screen.findByText(/Vai trò này chỉ được xem/);
  expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
});

test('protected Owner is entirely read-only and cannot submit a write', async () => {
  let writes = 0;
  server.use(
    http.put(`*/api/v1/roles/${fixtureIds.ownerRole}`, () => {
      writes++;

      return new HttpResponse(null, { status: 500 });
    }),
  );
  await mount(`/app/access/roles/${fixtureIds.ownerRole}?scope=all`);
  await screen.findByText(/Vai trò Owner được bảo vệ chỉ được xem/);
  expect(
    screen.queryByRole('button', { name: 'Lưu thay đổi' }),
  ).not.toBeInTheDocument();
  for (const control of screen.getAllByRole('checkbox', { name: /\./ }))
    expect(control).toBeDisabled();
  expect(
    screen.getByRole('switch', { name: 'Vai trò hoạt động' }),
  ).toBeDisabled();
  fireEvent.submit(screen.getByRole('form', { name: 'Chỉnh sửa vai trò' }));
  expect(writes).toBe(0);
});

test('late obsolete Property access cannot overwrite the current URL selection', async () => {
  server.use(
    http.get(`*/api/v1/properties/${P}/access`, async () => {
      await delay(200);

      return HttpResponse.json({
        propertyId: P,
        roleId: managerRole,
        roleName: 'Manager',
        roleCapabilities: ['property.read'],
        extraCapabilities: [],
        effectiveCapabilities: ['property.read'],
        accessVersion: fixtureActors.Owner.accessVersion,
        hasGlobalAccess: true,
      });
    }),
  );
  const { router } = await mount(`/app/access?propertyId=${P}`);
  await waitFor(() =>
    expect(
      screen.getByRole('combobox', { name: /Phạm vi khu trọ:/ }),
    ).toBeEnabled(),
  );
  await router.navigate(`/app/access?propertyId=${Q}`);
  await screen.findByRole('table', { name: 'Danh sách thành viên' });
  expect(router.state.location.search).toBe(`?propertyId=${Q}`);
  expect(
    screen.getByRole('combobox', { name: /Phạm vi khu trọ:/ }),
  ).toHaveTextContent('B ·');
});

test('Owner onboards a pre-existing unassigned account through the complete assignment editor', async () => {
  mockAccess[manager].assignments = [];
  const { user } = await mount(`/app/access/users/${manager}?scope=all`);
  const save = await screen.findByRole('button', { name: 'Lưu thay đổi' });
  expect(save).toBeDisabled();
  await waitFor(() =>
    expect(
      screen.getByRole('checkbox', { name: 'Owner toàn hệ thống' }),
    ).toBeEnabled(),
  );
  await user.click(screen.getByRole('button', { name: 'Thêm khu trọ' }));
  await user.click(screen.getByLabelText('Khu trọ', { exact: true }));
  await user.click(
    await screen.findByRole('button', { name: 'A · Khu trọ An Bình' }),
  );
  const role = screen.getByLabelText('Vai trò', { exact: true });
  await waitFor(() => expect(role).toBeEnabled());
  await user.click(role);
  await user.click(await screen.findByRole('option', { name: 'Manager' }));
  await user.click(save);
  await user.click(await screen.findByRole('button', { name: 'Xác nhận' }));
  await screen.findByText('Đã lưu thay đổi.');
  expect(useNotifications.getState().notifications[0].type).toBe('success');
  expect(mockAccess[manager].assignments).toEqual([
    { propertyId: P, roleId: managerRole, extraCapabilities: [] },
  ]);
});

test('Owner conversion confirms before writing and ignores hidden incomplete draft rows', async () => {
  const { user } = await mount(`/app/access/users/${manager}?scope=all`);
  const save = await screen.findByRole('button', { name: 'Lưu thay đổi' });
  expect(save).toBeDisabled();
  await waitFor(() =>
    expect(
      screen.getByRole('checkbox', { name: 'Owner toàn hệ thống' }),
    ).toBeEnabled(),
  );
  await user.click(screen.getByRole('button', { name: 'Thêm khu trọ' }));
  await user.click(
    screen.getByRole('checkbox', { name: 'Owner toàn hệ thống' }),
  );
  await user.click(save);
  await screen.findByRole('alertdialog', {
    name: 'Xác nhận thay đổi quyền truy cập?',
  });
  expect(mockAccess[manager].isGlobalOwner).toBe(false);
  await user.click(screen.getByRole('button', { name: 'Xác nhận' }));
  await screen.findByText('Đã lưu thay đổi.');
  expect(mockAccess[manager]).toMatchObject({
    isGlobalOwner: true,
    assignments: [],
  });
});

test('member editor rejects unreadable role assignments before a write', async () => {
  mockRoles.find((role) => role.id === fixtureIds.localRole)!.capabilities = [
    'tenant.read',
  ];
  const { user } = await mount(
    `/app/access/members/${manager}?propertyId=${P}`,
    'delegate',
  );
  const save = await screen.findByRole('button', { name: 'Lưu thay đổi' });
  await waitFor(() =>
    expect(
      screen.getByRole('checkbox', { name: /tenant\.manage/ }),
    ).toBeEnabled(),
  );
  await user.click(screen.getByLabelText('Vai trò khu trọ'));
  await user.click(
    await screen.findByRole('option', { name: 'Tra cứu khu trọ' }),
  );
  let writes = 0;
  server.use(
    http.put(`*/api/v1/properties/${P}/users/${manager}/access`, () => {
      writes++;

      return new HttpResponse(null, { status: 500 });
    }),
  );
  await user.click(save);
  expect(
    await screen.findByText('Thành viên phải giữ quyền property.read.'),
  ).toBeVisible();
  expect(screen.getByLabelText('Vai trò khu trọ')).toHaveFocus();
  expect(
    screen.queryByText('Kiểm tra thông tin trước khi lưu'),
  ).not.toBeInTheDocument();
  expect(useNotifications.getState().notifications).toHaveLength(0);
  expect(writes).toBe(0);
});

test('member role selector retains the unassigned choice and inline required validation', async () => {
  const { user } = await mount(
    `/app/access/members/${manager}?propertyId=${P}`,
    'delegate',
  );
  const role = await screen.findByLabelText('Vai trò khu trọ');
  const save = await screen.findByRole('button', { name: 'Lưu thay đổi' });
  await waitFor(() => expect(role).toBeEnabled());
  await user.click(role);
  await user.click(await screen.findByRole('option', { name: 'Chọn vai trò' }));
  await user.click(save);
  expect(
    await screen.findByText('Chọn vai trò đang hoạt động trong khu trọ.'),
  ).toBeVisible();
  expect(role).toHaveAttribute('aria-invalid', 'true');
  expect(mockAccess[manager].accessVersion).toBe(
    fixtureActors.Manager.accessVersion,
  );
});

test('delegate cannot grant a role whose complete permission set exceeds its ceiling', async () => {
  mockAccess[fixtureActors.Delegate.id].assignments = [
    {
      propertyId: P,
      roleId: fixtureIds.localRole,
      extraCapabilities: ['access.users.manage'],
    },
  ];
  const { user } = await mount(
    `/app/access/members/${manager}?propertyId=${P}`,
    'delegate',
  );
  const save = await screen.findByRole('button', { name: 'Lưu thay đổi' });
  await waitFor(() =>
    expect(screen.getByLabelText('Vai trò khu trọ')).toBeEnabled(),
  );
  await user.click(screen.getByLabelText('Vai trò khu trọ'));
  await user.click(
    await screen.findByRole('option', { name: 'Cashier/Accountant' }),
  );
  await user.click(save);
  await screen.findByText(
    'Quyền sau khi lưu vượt quá quyền của bạn tại khu trọ này.',
  );
  expect(useNotifications.getState().notifications).toHaveLength(0);
  expect(mockAccess[manager].accessVersion).toBe(
    fixtureActors.Manager.accessVersion,
  );
});

test('delegated local role changes cannot alter the acting member effective access', async () => {
  mockAccess[fixtureActors.Delegate.id].assignments = [
    {
      propertyId: P,
      roleId: fixtureIds.localRole,
      extraCapabilities: ['access.users.manage', 'access.roles.manage'],
    },
  ];
  const { user } = await mount(
    `/app/access/roles/${fixtureIds.localRole}?propertyId=${P}`,
    'delegate',
  );
  const save = await screen.findByRole('button', { name: 'Lưu thay đổi' });
  await waitFor(() =>
    expect(
      screen.getByRole('checkbox', { name: /tenant\.read/ }),
    ).toBeEnabled(),
  );
  await user.click(screen.getByRole('checkbox', { name: /tenant\.read/ }));
  await user.click(save);
  expect(
    await screen.findByText(
      'Không thể thay đổi quyền hiệu lực của chính bạn qua vai trò này.',
    ),
  ).toBeVisible();
  expect(
    screen.getByRole('group', { name: 'Quyền của vai trò' }),
  ).toHaveFocus();
  expect(useNotifications.getState().notifications).toHaveLength(0);
  expect(
    mockRoles.find((role) => role.id === fixtureIds.localRole)!.capabilities,
  ).toEqual(['property.read', 'tenant.read']);
});

test.each(['role', 'member'] as const)(
  '%s update rejects no-op, revert and a dirty background revision without a write',
  async (kind) => {
    const roleTarget = fixtureIds.localRole;
    const path =
      kind === 'role'
        ? `/app/access/roles/${roleTarget}?propertyId=${P}`
        : `/app/access/members/${manager}?propertyId=${P}`;
    const endpoint =
      kind === 'role'
        ? `/api/v1/properties/${P}/roles/${roleTarget}`
        : `/api/v1/properties/${P}/users/${manager}/access`;
    const { user, client } = await mount(path, 'delegate');
    const grant = await screen.findByRole('checkbox', {
      name: /tenant\.manage/,
    });
    await waitFor(() => expect(grant).toBeEnabled());
    const save = screen.getByRole('button', { name: 'Lưu thay đổi' });
    const form = screen.getByRole('form', {
      name: kind === 'role' ? 'Chỉnh sửa vai trò' : 'Phân quyền thành viên',
    });
    await waitFor(() => expect(client.isFetching()).toBe(0));
    const authorityReads = { actor: 0, access: 0 };
    let writes = 0;
    server.use(
      http.get('*/api/v1/users/me', () => {
        authorityReads.actor++;

        return HttpResponse.json(fixtureActors.Delegate);
      }),
      http.get(`*/api/v1/properties/${P}/access`, () => {
        authorityReads.access++;

        return HttpResponse.json(
          mockPropertyAccess(fixtureActors.Delegate.id, P),
        );
      }),
      http.put(`*${endpoint}`, () => {
        writes++;

        return new HttpResponse(null, { status: 500 });
      }),
    );
    expect(save).toBeDisabled();
    expect(save).toHaveAccessibleDescription('Không có thay đổi');
    fireEvent.submit(form);
    await user.click(grant);
    expect(save).toBeEnabled();
    await user.click(grant);
    expect(save).toBeDisabled();
    fireEvent.submit(form);
    await user.click(grant);
    expect(authorityReads).toEqual({ actor: 0, access: 0 });
    expect(writes).toBe(0);
    const nextRevision = crypto.randomUUID();
    await act(async () => {
      if (kind === 'role') {
        mockRoles.find((role) => role.id === roleTarget)!.version =
          nextRevision;
        const queries = client
          .getQueryCache()
          .findAll({ predicate: (query) => query.queryKey.includes('roles') });
        for (const query of queries)
          client.setQueryData(
            query.queryKey,
            mockRoles.map((role) => ({ ...role })),
          );
      } else {
        mockAccess[manager].accessVersion = nextRevision;
        const queries = client.getQueryCache().findAll({
          predicate: (query) =>
            query.queryKey.includes('member') &&
            query.queryKey.includes(manager),
        });
        for (const query of queries)
          client.setQueryData(
            query.queryKey,
            (current: Record<string, unknown>) => ({
              ...current,
              accessVersion: nextRevision,
            }),
          );
      }
    });
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Lưu thay đổi' }),
      ).toBeDisabled(),
    );
    expect(
      screen.queryByRole('region', { name: 'Khôi phục dữ liệu' }),
    ).not.toBeInTheDocument();
    expect(grant).toBeChecked();
    expect(save).toBeDisabled();
    fireEvent.submit(form);
    expect(writes).toBe(0);
    expect(
      screen.queryByRole('button', { name: 'Tải lại dữ liệu' }),
    ).not.toBeInTheDocument();
    expect(grant).toBeChecked();
    expect(writes).toBe(0);
  },
);

test.each(['role', 'member', 'user'] as const)(
  'unknown returned permissions keep %s read-only without dropping identifiers',
  async (kind) => {
    const key = 'future.permission';
    if (kind === 'role')
      mockRoles
        .find((role) => role.id === fixtureIds.localRole)!
        .capabilities.push(key);
    else mockAccess[manager].assignments[0].extraCapabilities.push(key);
    const path =
      kind === 'role'
        ? `/app/access/roles/${fixtureIds.localRole}?propertyId=${P}`
        : kind === 'member'
          ? `/app/access/members/${manager}?propertyId=${P}`
          : `/app/access/users/${manager}?scope=all`;
    let writes = 0;
    server.use(
      http.put('*/api/v1/*', () => {
        writes++;

        return new HttpResponse(null, { status: 500 });
      }),
    );
    await mount(path);
    await screen.findByText(/Có quyền chưa được nhận diện/);
    expect(screen.getAllByText(key).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
    fireEvent.submit(
      screen.getByRole('form', {
        name:
          kind === 'role'
            ? 'Chỉnh sửa vai trò'
            : kind === 'member'
              ? 'Phân quyền thành viên'
              : 'Chỉnh sửa phân quyền',
      }),
    );
    expect(writes).toBe(0);
  },
);

test('removing an overlapping explicit grant retains role-derived access', async () => {
  mockAccess[manager].assignments[0].extraCapabilities = ['tenant.read'];
  const { user } = await mount(
    `/app/access/members/${manager}?propertyId=${P}`,
  );
  await user.click(await screen.findByText(/^Quyền bổ sung \(1\)$/));
  const overlap = screen.getByRole('checkbox', { name: /tenant\.read/ });
  await waitFor(() => expect(overlap).toBeEnabled());
  await user.click(overlap);
  expect(
    screen.queryByRole('checkbox', { name: /tenant\.read/ }),
  ).not.toBeInTheDocument();
  expect(
    screen.getByText(/Từ vai trò: 6 · Bổ sung: 0 · Hiệu lực: 6/),
  ).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
  await waitFor(() =>
    expect(mockAccess[manager].assignments[0].extraCapabilities).toEqual([]),
  );
  expect(mockAccess[manager].assignments[0].roleId).toBe(managerRole);
});

test('role search and activity filters use the complete scoped response and retain return context', async () => {
  mockRoles.find((role) => role.id === fixtureIds.localRole)!.isActive = false;
  const { user, router } = await mount(`/app/access?propertyId=${P}&tab=roles`);
  await screen.findByRole('table', { name: 'Danh sách vai trò' });
  await user.click(
    screen.getByRole('combobox', { name: 'Trạng thái vai trò' }),
  );
  await user.click(screen.getByRole('option', { name: 'Ngưng hoạt động' }));
  await user.type(screen.getByLabelText('Tìm vai trò'), 'Tra cứu');
  await waitFor(() => expect(router.state.location.search).toContain('q=Tra'));
  const table = screen.getByRole('table', { name: 'Danh sách vai trò' });
  expect(within(table).queryByText('Manager')).not.toBeInTheDocument();
  const primary = within(table).getByRole('link', {
    name: /^Tra cứu khu trọ/,
  });
  const eyeAction = within(table).getByRole('link', {
    name: 'Xem vai trò Tra cứu khu trọ',
  });
  expect(primary).toHaveAttribute('href', eyeAction.getAttribute('href'));
  await user.click(primary);
  await user.click(screen.getByRole('link', { name: 'Quay lại danh sách' }));
  await waitFor(() =>
    expect(router.state.location.search).toContain('status=inactive'),
  );
  expect(
    screen.getByRole('combobox', { name: 'Trạng thái vai trò' }),
  ).toHaveTextContent('Ngưng hoạt động');
});

test('role API field validation uses one notification and an associated inline message', async () => {
  const { user, client } = await mount(
    `/app/access/roles/new?propertyId=${P}`,
    'delegate',
  );
  const create = await screen.findByRole('button', { name: 'Tạo vai trò' });
  await waitFor(() => expect(create).toBeEnabled());
  await waitFor(() => expect(client.isFetching()).toBe(0));
  const reads = { actor: 0, access: 0 };
  let readsAtWrite: typeof reads | undefined;
  server.use(
    http.get('*/api/v1/users/me', () => {
      reads.actor++;

      return HttpResponse.json(fixtureActors.Delegate);
    }),
    http.get(`*/api/v1/properties/${P}/access`, () => {
      reads.access++;

      return HttpResponse.json(
        mockPropertyAccess(fixtureActors.Delegate.id, P),
      );
    }),
    http.post(`*/api/v1/properties/${P}/roles`, () => {
      readsAtWrite = { ...reads };

      return HttpResponse.json(
        {
          title: 'Validation',
          errors: { Name: ['Tên vai trò đã tồn tại.'] },
        },
        { status: 400 },
      );
    }),
  );
  fireEvent.submit(screen.getByRole('form', { name: 'Chỉnh sửa vai trò' }));
  await waitFor(() =>
    expect(screen.getByLabelText('Tên vai trò')).toHaveAttribute(
      'aria-invalid',
      'true',
    ),
  );
  expect(reads).toEqual({ actor: 0, access: 0 });
  expect(readsAtWrite).toBeUndefined();
  expect(useNotifications.getState().notifications).toHaveLength(0);
  await user.type(screen.getByLabelText('Tên vai trò'), 'Trùng tên');
  await user.click(create);
  await waitFor(() =>
    expect(screen.getByLabelText('Tên vai trò')).toHaveAttribute(
      'aria-invalid',
      'true',
    ),
  );
  expect(screen.getByLabelText('Tên vai trò')).toHaveAccessibleDescription(
    'Tên vai trò đã tồn tại.',
  );
  expect(useNotifications.getState().notifications).toHaveLength(1);
  expect(readsAtWrite).toEqual({ actor: 1, access: 1 });
  expect(
    screen.queryByText('Kiểm tra thông tin trước khi lưu'),
  ).not.toBeInTheDocument();
});

test('duplicate Property assignments show a group error and focus without writes or notifications', async () => {
  const { user } = await mount(`/app/access/users/${manager}?scope=all`);
  const save = await screen.findByRole('button', { name: 'Lưu thay đổi' });
  const second = screen.getByRole('group', { name: /^Khu trọ 2/ });
  await waitFor(() =>
    expect(
      within(second).getByLabelText('Khu trọ', { exact: true }),
    ).toBeEnabled(),
  );
  await user.click(within(second).getByLabelText('Khu trọ', { exact: true }));
  await user.click(
    await screen.findByRole('button', {
      name: 'A · Khu trọ An Bình',
    }),
  );
  await user.click(within(second).getByLabelText('Vai trò', { exact: true }));
  await user.click(await screen.findByRole('option', { name: 'Manager' }));
  await user.click(save);
  expect(
    await screen.findByText('Mỗi khu trọ chỉ được phân quyền một lần.'),
  ).toBeVisible();
  expect(
    screen.getByRole('group', { name: 'Phân quyền khu trọ' }),
  ).toHaveFocus();
  expect(useNotifications.getState().notifications).toHaveLength(0);
});

test('an initial authority rejection stays blocked until the editor is reopened', async () => {
  let reads = 0;
  let deny = true;
  server.use(
    http.get(`*/api/v1/properties/${P}/access`, () => {
      reads++;

      return reads > 1 && deny
        ? HttpResponse.json({ code: 'forbidden' }, { status: 403 })
        : HttpResponse.json(mockPropertyAccess(fixtureActors.Delegate.id, P));
    }),
  );
  const { user, router } = await mount(
    `/app/access/members/${manager}?propertyId=${P}`,
    'delegate',
  );
  await waitFor(() =>
    expect(useNotifications.getState().notifications).toHaveLength(1),
  );
  expect(screen.getByLabelText('Vai trò khu trọ')).toBeDisabled();
  await user.click(screen.getByRole('button', { name: 'Đóng thông báo' }));
  deny = false;
  expect(
    screen.queryByRole('button', { name: 'Tải lại quyền và dữ liệu' }),
  ).not.toBeInTheDocument();
  expect(screen.getByLabelText('Vai trò khu trọ')).toBeDisabled();
  await act(() => router.navigate('/app/access?propertyId=' + P));
  await screen.findByRole('table', { name: 'Danh sách thành viên' });
  await act(() =>
    router.navigate('/app/access/members/' + manager + '?propertyId=' + P),
  );
  await waitFor(() =>
    expect(screen.getByLabelText('Vai trò khu trọ')).toBeEnabled(),
  );
  expect(
    screen.queryByRole('region', { name: 'Khôi phục quyền truy cập' }),
  ).not.toBeInTheDocument();
});

test.each(['property', 'revision'] as const)(
  'invalid %s authority preserves the role draft and cache without a write or duplicate feedback',
  async (invalid) => {
    const { user, client } = await mount(
      `/app/access/roles/${fixtureIds.localRole}?propertyId=${P}`,
      'delegate',
    );
    const grant = await screen.findByRole('checkbox', {
      name: /tenant\.manage/,
    });
    await waitFor(() => expect(grant).toBeEnabled());
    await waitFor(() => expect(client.isFetching()).toBe(0));
    const queryKey = hierarchyKeys.access(fixtureActors.Delegate, P);
    const accepted = client.getQueryData(queryKey);
    let writes = 0;
    let authorityReads = 0;
    server.use(
      http.get(`*/api/v1/properties/${P}/access`, () => {
        authorityReads++;

        return HttpResponse.json({
          ...mockPropertyAccess(fixtureActors.Delegate.id, P),
          ...(invalid === 'property'
            ? { propertyId: Q }
            : { accessVersion: fixtureActors.Owner.accessVersion }),
        });
      }),
      http.put(`*/api/v1/properties/${P}/roles/${fixtureIds.localRole}`, () => {
        writes++;

        return new HttpResponse(null, { status: 500 });
      }),
    );
    await user.click(grant);
    await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Lưu thay đổi' }),
      ).toBeDisabled(),
    );
    expect(
      screen.queryByRole('region', { name: 'Khôi phục dữ liệu' }),
    ).not.toBeInTheDocument();
    expect(grant).toBeChecked();
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
    expect(authorityReads).toBe(1);
    expect(writes).toBe(0);
    expect(client.getQueryData(queryKey)).toEqual(accepted);
    expect(useNotifications.getState().notifications).toHaveLength(1);
  },
);

test('a scoped authority read completed after a Property switch cannot update either scope cache', async () => {
  const view = await mount(`/app/access?propertyId=${P}`);
  await screen.findByRole('table', { name: 'Danh sách thành viên' });
  await waitFor(() => expect(view.client.isFetching()).toBe(0));
  const queryKey = hierarchyKeys.access(fixtureActors.Owner, P);
  const accepted = view.client.getQueryData(queryKey);
  let release!: () => void;
  let started!: () => void;
  const response = new Promise<void>((resolve) => {
    release = resolve;
  });
  const request = new Promise<void>((resolve) => {
    started = resolve;
  });
  server.use(
    http.get(`*/api/v1/properties/${P}/access`, async () => {
      started();
      await response;

      return HttpResponse.json({
        ...mockPropertyAccess(fixtureActors.Owner.id, P),
        roleName: 'Obsolete authority response',
      });
    }),
  );
  let outcome!: Promise<unknown>;
  await act(async () => {
    outcome = view
      .getContext()
      .revalidateAuthority()
      .catch((cause: unknown) => cause);
    await request;
  });
  await act(async () => {
    await view.router.navigate(`/app/access?propertyId=${Q}`);
  });
  await waitFor(() => expect(view.getContext().status).toBe('ready'));
  const current = view.client.getQueryData(
    hierarchyKeys.access(fixtureActors.Owner, Q),
  );
  await act(async () => {
    release();
    expect(await outcome).toBeInstanceOf(Error);
  });
  expect(view.getContext().selection).toEqual({
    kind: 'property',
    propertyId: Q,
  });
  expect(view.getContext().error).toBeNull();
  expect(view.client.getQueryData(queryKey)).toEqual(accepted);
  expect(
    view.client.getQueryData(hierarchyKeys.access(fixtureActors.Owner, Q)),
  ).toEqual(current);
});

test('Owner toggles preserve all saved assignments and return to an unchanged form', async () => {
  const before = structuredClone(mockAccess[manager]);
  const { user } = await mount(`/app/access/users/${manager}?scope=all`);
  const owner = await screen.findByRole('checkbox', {
    name: 'Owner toàn hệ thống',
  });
  await waitFor(() => expect(owner).toBeEnabled());

  for (let round = 0; round < 2; round++) {
    await user.click(owner);
    expect(
      screen.queryByRole('group', { name: 'Khu trọ 1' }),
    ).not.toBeInTheDocument();
    await user.click(owner);

    for (const [index, assignment] of before.assignments.entries()) {
      const row = screen.getByRole('group', { name: `Khu trọ ${index + 1}` });
      expect(within(row).getByLabelText('Vai trò')).toHaveTextContent(
        mockRoles.find((role) => role.id === assignment.roleId)!.name,
      );
    }

    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
  }

  expect(mockAccess[manager]).toEqual(before);
});

test('Owner toggles preserve unsaved grants, added rows and removed properties', async () => {
  const before = structuredClone(mockAccess[manager]);
  const { user } = await mount(`/app/access/users/${manager}?scope=all`);
  const owner = await screen.findByRole('checkbox', {
    name: 'Owner toàn hệ thống',
  });
  await waitFor(() => expect(owner).toBeEnabled());
  await user.click(screen.getAllByText(/^Quyền bổ sung \(\d+\)$/)[0]);
  await user.click(
    screen.getAllByRole('checkbox', { name: /tenant\.manage/ })[0],
  );
  await user.click(screen.getByRole('button', { name: 'Gỡ khu trọ 2' }));
  await user.click(screen.getByRole('button', { name: 'Thêm khu trọ' }));

  for (let round = 0; round < 2; round++) {
    await user.click(owner);
    await user.click(owner);
    const first = screen.getByRole('group', { name: 'Khu trọ 1' });
    await user.click(within(first).getByText(/^Quyền bổ sung \(\d+\)$/));
    expect(
      within(first).getByRole('checkbox', { name: /tenant\.manage/ }),
    ).toBeChecked();
    const second = screen.getByRole('group', { name: 'Khu trọ 2' });
    expect(within(second).getByLabelText('Vai trò')).toHaveTextContent(
      'Chọn vai trò',
    );
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeEnabled();
  }

  expect(mockAccess[manager]).toEqual(before);
});

test('Owner confirmation dismissal preserves the draft and successful conversion clears its baseline', async () => {
  const { user } = await mount(`/app/access/users/${manager}?scope=all`);
  const owner = await screen.findByRole('checkbox', {
    name: 'Owner toàn hệ thống',
  });
  await waitFor(() => expect(owner).toBeEnabled());
  await user.click(owner);
  await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
  await user.click(
    within(await screen.findByRole('alertdialog')).getByRole('button', {
      name: 'Hủy',
    }),
  );
  await user.click(owner);
  expect(screen.getByRole('group', { name: 'Khu trọ 1' })).toBeInTheDocument();
  await user.click(owner);
  await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
  await user.click(await screen.findByRole('button', { name: 'Xác nhận' }));
  await screen.findByText('Đã lưu thay đổi.');
  expect(mockAccess[manager]).toMatchObject({
    isGlobalOwner: true,
    assignments: [],
  });
  await user.click(owner);
  expect(
    screen.queryByRole('group', { name: 'Khu trọ 1' }),
  ).not.toBeInTheDocument();
});

test('property removal updates only the draft and one save confirmation controls the write', async () => {
  const before = structuredClone(mockAccess[manager]);
  const { user } = await mount(`/app/access/users/${manager}?scope=all`);
  const remove = await screen.findByRole('button', { name: 'Gỡ khu trọ 2' });
  await waitFor(() => expect(remove).toBeEnabled());
  let writes = 0;
  server.use(
    http.put(`*/api/v1/users/${manager}/access`, async ({ request }) => {
      writes++;

      return HttpResponse.json({
        ...before,
        ...((await request.json()) as object),
        accessVersion: crypto.randomUUID(),
      });
    }),
  );
  await user.click(remove);
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(
    screen.queryByRole('group', { name: 'Khu trọ 2' }),
  ).not.toBeInTheDocument();
  expect(mockAccess[manager].assignments).toEqual(before.assignments);
  expect(writes).toBe(0);
  const save = screen.getByRole('button', { name: 'Lưu thay đổi' });
  await user.click(save);
  const dialog = await screen.findByRole('alertdialog');
  expect(screen.getAllByRole('alertdialog')).toHaveLength(1);
  await user.click(within(dialog).getByRole('button', { name: 'Hủy' }));
  expect(
    screen.queryByRole('group', { name: 'Khu trọ 2' }),
  ).not.toBeInTheDocument();
  expect(writes).toBe(0);
  await user.click(save);
  await user.click(await screen.findByRole('button', { name: 'Xác nhận' }));
  await screen.findByText('Đã lưu thay đổi.');
  expect(writes).toBe(1);
  expect(save).toBeDisabled();
});

test('user assignments separate inherited permissions and retain overlapping grants until removed', async () => {
  mockAccess[manager].assignments[0].extraCapabilities = ['tenant.read'];
  const { user } = await mount(`/app/access/users/${manager}?scope=all`);
  const first = await screen.findByRole('group', { name: 'Khu trọ 1' });
  await waitFor(() =>
    expect(within(first).getByLabelText('Vai trò')).toBeEnabled(),
  );
  await user.click(within(first).getByText(/^Quyền bổ sung \(\d+\)$/));
  await user.click(within(first).getByText(/^Quyền từ vai trò \(\d+\)$/));
  const inherited = within(first).getByRole('region', {
    name: 'Quyền từ vai trò',
  });
  expect(within(inherited).getAllByRole('listitem').length).toBe(6);
  expect(within(inherited).queryByRole('checkbox')).not.toBeInTheDocument();
  const extras = within(first).getByRole('group', { name: 'Quyền bổ sung' });
  const overlap = within(extras).getByRole('checkbox', {
    name: /tenant\.read/,
  });
  expect(overlap).toBeChecked();
  expect(overlap).toBeEnabled();
  expect(within(extras).getByText('Đã có từ vai trò')).toBeVisible();
  expect(
    within(extras).queryByRole('checkbox', { name: /property\.read/ }),
  ).not.toBeInTheDocument();
  expect(mockAccess[manager].assignments[0].extraCapabilities).toEqual([
    'tenant.read',
  ]);
  await user.click(overlap);
  expect(
    within(extras).queryByRole('checkbox', { name: /tenant\.read/ }),
  ).not.toBeInTheDocument();
  expect(within(inherited).getAllByRole('listitem').length).toBe(6);
  expect(
    within(first).getByText(/Từ vai trò: 6 · Bổ sung: 0 · Hiệu lực: 6/),
  ).toBeVisible();
  expect(screen.queryByText('Xem mã quyền')).not.toBeInTheDocument();
  expect(
    screen.queryByRole('region', { name: 'Ảnh hưởng thay đổi phân quyền' }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
  await user.click(await screen.findByRole('button', { name: 'Xác nhận' }));
  await screen.findByText('Đã lưu thay đổi.');
  expect(mockAccess[manager].assignments[0].extraCapabilities).toEqual([]);
  expect(mockAccess[manager].assignments[0].roleId).toBe(managerRole);
});

test('role changes recalculate both sections and confirm once while save dismissal stays blocked', async () => {
  const { user } = await mount(`/app/access/users/${manager}?scope=all`);
  const first = await screen.findByRole('group', { name: 'Khu trọ 1' });
  const role = within(first).getByLabelText('Vai trò');
  await waitFor(() => expect(role).toBeEnabled());
  await user.click(within(first).getByText(/^Quyền bổ sung \(\d+\)$/));
  await user.click(within(first).getByText(/^Quyền từ vai trò \(\d+\)$/));
  await user.click(role);
  await user.click(
    await screen.findByRole('option', { name: 'Tra cứu khu trọ' }),
  );
  expect(
    within(first).getByText(/Từ vai trò: 2 · Bổ sung: 0 · Hiệu lực: 2/),
  ).toBeVisible();
  expect(
    within(
      within(first).getByRole('region', { name: 'Quyền từ vai trò' }),
    ).getAllByRole('listitem'),
  ).toHaveLength(2);
  expect(
    within(first).getByRole('checkbox', { name: /property\.manage/ }),
  ).toBeEnabled();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  let writes = 0;
  server.use(
    http.put(`*/api/v1/users/${manager}/access`, async ({ request }) => {
      writes++;
      const payload = await request.json();
      await gate;

      return HttpResponse.json({
        ...mockAccess[manager],
        ...(payload as object),
        accessVersion: crypto.randomUUID(),
      });
    }),
  );
  await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
  const dialog = await screen.findByRole('alertdialog');
  const confirm = within(dialog).getByRole('button', { name: 'Xác nhận' });
  await user.click(confirm);
  await waitFor(() => expect(writes).toBe(1));
  expect(confirm).toBeDisabled();
  expect(within(dialog).getByRole('button', { name: 'Hủy' })).toBeDisabled();
  await user.keyboard('{Escape}');
  expect(dialog).toBeInTheDocument();
  release();
  await screen.findByText('Đã lưu thay đổi.');
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(writes).toBe(1);
});

test('failed Owner save retains assignments and Cancel restores the saved baseline', async () => {
  const before = structuredClone(mockAccess[manager]);
  const { user } = await mount(`/app/access/users/${manager}?scope=all`);
  const owner = await screen.findByRole('checkbox', {
    name: 'Owner toàn hệ thống',
  });
  await waitFor(() => expect(owner).toBeEnabled());
  await user.click(screen.getByRole('button', { name: 'Gỡ khu trọ 2' }));
  await user.click(owner);
  const writes = vi.fn();
  server.use(
    http.put(`*/api/v1/users/${manager}/access`, async ({ request }) => {
      writes(await request.json());

      return HttpResponse.json(
        {
          title: 'Invalid change',
          status: 400,
          errors: { isGlobalOwner: ['Không thể cấp Owner.'] },
        },
        { status: 400 },
      );
    }),
  );
  await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
  await user.click(await screen.findByRole('button', { name: 'Xác nhận' }));
  await waitFor(() =>
    expect(
      screen.getByRole('checkbox', { name: 'Owner toàn hệ thống' }),
    ).toHaveAccessibleDescription('Không thể cấp Owner.'),
  );
  expect(writes).toHaveBeenCalledWith({
    accessVersion: before.accessVersion,
    isGlobalOwner: true,
    assignments: [],
  });
  await user.click(owner);
  expect(screen.getByRole('group', { name: 'Khu trọ 1' })).toBeInTheDocument();
  expect(
    screen.queryByRole('group', { name: 'Khu trọ 2' }),
  ).not.toBeInTheDocument();
  await user.click(
    within(
      screen.getByRole('form', { name: 'Chỉnh sửa phân quyền' }),
    ).getByRole('button', { name: 'Hủy' }),
  );
  await user.click(await screen.findByRole('button', { name: 'Bỏ thay đổi' }));
  expect(screen.getByRole('group', { name: 'Khu trọ 2' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
  expect(mockAccess[manager]).toEqual(before);
});

test.each([
  ['users', 'Danh sách người dùng', 'User list', 'Người dùng', 'Users'],
  ['roles', 'Danh sách vai trò', 'Role list', 'Vai trò', 'Role'],
])(
  'Access %s columns translate without changing scoped row links',
  async (tab, viLabel, enLabel, viHeader, enHeader) => {
    const { router } = await mount(`/app/access?scope=all&tab=${tab}`);
    const table = await screen.findByRole('table', { name: viLabel });
    expect(
      within(table).getByRole('columnheader', { name: viHeader }),
    ).toBeVisible();
    const links = within(table)
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'));
    const location = router.state.location;

    await act(async () => {
      await appI18n.changeLanguage('en');
    });

    const translated = await screen.findByRole('table', { name: enLabel });
    expect(
      within(translated).getByRole('columnheader', { name: enHeader }),
    ).toBeVisible();
    expect(
      within(translated).getByRole('columnheader', { name: 'Status' }),
    ).toBeVisible();
    expect(
      within(translated)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(links);
    expect(router.state.location).toBe(location);
  },
);
