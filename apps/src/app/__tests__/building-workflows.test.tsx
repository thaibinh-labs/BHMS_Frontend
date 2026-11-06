import { within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';

import PropertiesRoute from '@/app/routes/app/properties';
import AppRoot from '@/app/routes/app/root';
import { useNotifications } from '@/components/ui/notifications';
import { apiRoutes } from '@/lib/api-routes';
import { createHttpSessionPort } from '@/lib/session/http-session-port';
import { tokenStore } from '@/lib/session/token-store';
import {
  fixtureIds,
  mockProperties,
  mockBuildings,
  mockFloors,
  resetAccessFixtures,
} from '@/testing/mocks/access-fixtures';
import { resetMockSession } from '@/testing/mocks/handlers';
import { server } from '@/testing/mocks/server';
import { render, screen, userEvent, waitFor } from '@/testing/test-utils';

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

beforeEach(() => {
  useNotifications.setState(useNotifications.getInitialState(), true);
  resetMockSession();
  resetAccessFixtures();
  tokenStore.clear();
  sessionStorage.clear();
});

let unmountCurrent: (() => void) | undefined;

afterEach(() => {
  unmountCurrent?.();
  tokenStore.clear();
});

const mount = async (path: string, role = 'owner') => {
  await createHttpSessionPort().signIn({
    email: `${role}@local`,
    password: 'demo',
  });
  const router = createMemoryRouter(
    [
      {
        path: '/app',
        element: <AppRoot />,
        children: [{ path: 'properties/*', element: <PropertiesRoute /> }],
      },
    ],
    { initialEntries: [path] },
  );
  unmountCurrent = render(<RouterProvider router={router} />).unmount;

  return router;
};

const p = fixtureIds.propertyA;

const path = () =>
  `/app/properties/${p}/buildings/${mockBuildings[0].id}?propertyId=${p}`;

const createPath = (id = p) =>
  `/app/properties/${id}/buildings/new?propertyId=${id}`;

const openAction = async (name: string) => {
  await screen.findByRole('button', { name: 'Chỉnh sửa tòa nhà' });
  const direct = screen.queryByRole('button', { name });

  if (direct) await userEvent.click(direct);
  else {
    await userEvent.click(
      screen.getByRole('button', { name: 'Thêm thao tác trang' }),
    );
    await userEvent.click(await screen.findByRole('menuitem', { name }));
  }
};

test('Building creation validates locally, preserves duplicate code and navigates after scoped success', async () => {
  const router = await mount(createPath(), 'manager');
  await userEvent.click(
    await screen.findByRole('button', { name: 'Tạo tòa nhà' }),
  );
  expect(screen.getByLabelText('Mã tòa nhà')).toHaveFocus();
  expect(useNotifications.getState().notifications).toHaveLength(0);
  expect(mockBuildings).toHaveLength(1);
  await userEvent.type(screen.getByLabelText('Mã tòa nhà'), 'B1');
  await userEvent.type(screen.getByLabelText('Tên tòa nhà'), 'New building');
  await userEvent.click(screen.getByRole('button', { name: 'Tạo tòa nhà' }));
  await screen.findByText('Mã đã được sử dụng trong phạm vi này.');
  expect(screen.getByLabelText('Tên tòa nhà')).toHaveValue('New building');
  expect(
    screen.queryByRole('region', { name: 'Khôi phục tòa nhà' }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: 'Tải lại dữ liệu' }),
  ).not.toBeInTheDocument();
  await userEvent.clear(screen.getByLabelText('Mã tòa nhà'));
  await userEvent.type(screen.getByLabelText('Mã tòa nhà'), 'B2');
  await userEvent.click(screen.getByRole('button', { name: 'Tạo tòa nhà' }));
  await waitFor(() =>
    expect(router.state.location.pathname).toContain(mockBuildings[1].id),
  );
  expect(mockBuildings[1]).toMatchObject({
    propertyId: p,
    code: 'B2',
    name: 'New building',
  });
});

test('Building code uniqueness is scoped to Property', async () => {
  const router = await mount(createPath(fixtureIds.propertyB));
  await userEvent.type(await screen.findByLabelText('Mã tòa nhà'), 'B1');
  await userEvent.type(screen.getByLabelText('Tên tòa nhà'), 'Other branch');
  await userEvent.click(screen.getByRole('button', { name: 'Tạo tòa nhà' }));
  await waitFor(() =>
    expect(router.state.location.pathname).toContain(mockBuildings[1].id),
  );
  expect(mockBuildings[1].propertyId).toBe(fixtureIds.propertyB);
});

test('inactive Property retains Building reads and blocks creation', async () => {
  mockProperties[0].status = 'inactive';
  await mount(createPath());
  expect(
    await screen.findByRole('button', { name: 'Tạo tòa nhà' }),
  ).toBeDisabled();
  expect(mockBuildings).toHaveLength(1);
});

test('stale Building edit retains draft and immutable code without a recovery panel', async () => {
  await mount(path());
  await openAction('Chỉnh sửa tòa nhà');
  const dialog = within(await screen.findByRole('dialog'));
  expect(dialog.getByLabelText('Mã tòa nhà')).toHaveAttribute('readonly');
  expect(dialog.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
  await userEvent.clear(dialog.getByLabelText('Tên tòa nhà'));
  await userEvent.type(dialog.getByLabelText('Tên tòa nhà'), 'My draft');
  mockBuildings[0].version++;
  mockBuildings[0].name = 'Other editor';
  await userEvent.click(dialog.getByRole('button', { name: 'Lưu thay đổi' }));
  await waitFor(() =>
    expect(dialog.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled(),
  );
  expect(
    dialog.queryByRole('region', { name: 'Khôi phục tòa nhà' }),
  ).not.toBeInTheDocument();
  expect(dialog.getByLabelText('Tên tòa nhà')).toHaveValue('My draft');
  expect(dialog.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
  expect(
    dialog.queryByRole('button', { name: 'Tải lại dữ liệu' }),
  ).not.toBeInTheDocument();
  await userEvent.click(dialog.getByRole('button', { name: 'Hủy' }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  await openAction('Chỉnh sửa tòa nhà');
  const reopened = within(await screen.findByRole('dialog'));
  await waitFor(() =>
    expect(reopened.getByLabelText('Tên tòa nhà')).toHaveValue('Other editor'),
  );
});

test('active Floor blocks Building deactivation without cascading or losing reason', async () => {
  const building = mockBuildings[0];
  mockFloors.push({
    id: crypto.randomUUID(),
    propertyId: p,
    buildingId: building.id,
    code: 'F1',
    name: 'Floor',
    displayOrder: null,
    status: 'active',
    version: 1,
  });
  await mount(path());
  await openAction('Ngưng hoạt động tòa nhà');
  const dialog = within(await screen.findByRole('dialog'));
  await userEvent.type(dialog.getByLabelText('Lý do'), 'Closure');
  await userEvent.click(dialog.getByRole('checkbox'));
  await userEvent.click(dialog.getByRole('button', { name: 'Xác nhận' }));
  await screen.findByText('Trạng thái không cho phép thao tác');
  expect(dialog.getByLabelText('Lý do')).toHaveValue('Closure');
  expect(mockBuildings[0].status).toBe('active');
  expect(mockFloors[0].status).toBe('active');
});

test('cross-Property response identity is rejected before facts or commands render', async () => {
  server.use(
    http.get(
      `*${apiRoutes.buildings.detail(':propertyId', ':buildingId')}`,
      () =>
        HttpResponse.json({
          ...mockBuildings[0],
          propertyId: fixtureIds.propertyB,
        }),
    ),
  );
  await mount(path());
  await screen.findByRole('heading', { name: 'Chi tiết tòa nhà' });
  await screen.findByText(/Không thể/);
  expect(
    screen.queryByRole('button', { name: 'Chỉnh sửa tòa nhà' }),
  ).not.toBeInTheDocument();
});

test('inactive Building can be edited and lifecycle transitions accept current versions', async () => {
  mockBuildings[0].status = 'inactive';
  await mount(path());
  await openAction('Chỉnh sửa tòa nhà');
  const dialog = within(await screen.findByRole('dialog'));
  await userEvent.clear(dialog.getByLabelText('Tên tòa nhà'));
  await userEvent.type(
    dialog.getByLabelText('Tên tòa nhà'),
    'Updated building',
  );
  await userEvent.click(dialog.getByRole('button', { name: 'Lưu thay đổi' }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(mockBuildings[0]).toMatchObject({
    name: 'Updated building',
    status: 'inactive',
    version: 2,
  });

  for (const name of ['Kích hoạt lại tòa nhà', 'Ngưng hoạt động tòa nhà']) {
    await openAction(name);
    const transition = within(await screen.findByRole('dialog'));
    await userEvent.type(transition.getByLabelText('Lý do'), 'Lifecycle check');
    await userEvent.click(transition.getByRole('checkbox'));
    await userEvent.click(transition.getByRole('button', { name: 'Xác nhận' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  }

  expect(mockBuildings[0]).toMatchObject({ status: 'inactive', version: 4 });
});
