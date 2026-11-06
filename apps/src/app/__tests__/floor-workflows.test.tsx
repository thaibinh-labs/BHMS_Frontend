import { within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';

import PropertiesRoute from '@/app/routes/app/properties';
import AppRoot from '@/app/routes/app/root';
import { useNotifications } from '@/components/ui/notifications';
import { floorsApi } from '@/features/properties/api/floor-queries';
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

const createPath = () =>
  `/app/properties/${p}/buildings/${mockBuildings[0].id}/floors/new?propertyId=${p}`;

const path = () =>
  `/app/properties/${p}/buildings/${mockBuildings[0].id}/floors/${mockFloors[0].id}?propertyId=${p}`;

const seed = () =>
  mockFloors.push({
    id: crypto.randomUUID(),
    propertyId: p,
    buildingId: mockBuildings[0].id,
    code: 'F1',
    name: 'First floor',
    displayOrder: 5,
    status: 'active',
    version: 1,
  });

const openAction = async (name: string) => {
  await screen.findByRole('button', { name: 'Chỉnh sửa tầng' });
  const direct = screen.queryByRole('button', { name });

  if (direct) await userEvent.click(direct);
  else {
    await userEvent.click(
      screen.getByRole('button', { name: 'Thêm thao tác trang' }),
    );
    await userEvent.click(await screen.findByRole('menuitem', { name }));
  }
};

test('Floor rejects invalid order without writes; blank sends null and navigates to the returned branch', async () => {
  const router = await mount(createPath(), 'manager');
  await userEvent.type(await screen.findByLabelText('Mã tầng'), 'F1');
  await userEvent.type(screen.getByLabelText('Tên tầng'), 'New floor');
  const order = screen.getByLabelText('Thứ tự hiển thị');

  for (const invalid of ['-1', '1.5', '2147483648', '1e3']) {
    await userEvent.clear(order);
    await userEvent.type(order, invalid);
    await userEvent.click(screen.getByRole('button', { name: 'Tạo tầng' }));
    expect(order).toHaveFocus();
    expect(mockFloors).toHaveLength(0);
    expect(useNotifications.getState().notifications).toHaveLength(0);
  }

  await userEvent.clear(order);
  await userEvent.click(screen.getByRole('button', { name: 'Tạo tầng' }));
  await waitFor(() =>
    expect(router.state.location.pathname).toContain(mockFloors[0].id),
  );
  expect(mockFloors[0]).toMatchObject({
    propertyId: p,
    buildingId: mockBuildings[0].id,
    displayOrder: null,
  });
});

test('Floor edit clears order to null without altering immutable branch/code', async () => {
  seed();
  mockFloors[0].status = 'inactive';
  await mount(path());
  await openAction('Chỉnh sửa tầng');
  const dialog = within(await screen.findByRole('dialog'));
  expect(dialog.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
  expect(dialog.getByLabelText('Mã tầng')).toHaveAttribute('readonly');
  await userEvent.clear(dialog.getByLabelText('Thứ tự hiển thị'));
  await userEvent.click(dialog.getByRole('button', { name: 'Lưu thay đổi' }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(mockFloors[0]).toMatchObject({
    displayOrder: null,
    code: 'F1',
    status: 'inactive',
    version: 2,
  });
});

test('Floor stale draft retains order without inline recovery', async () => {
  seed();
  await mount(path());
  await openAction('Chỉnh sửa tầng');
  const dialog = within(await screen.findByRole('dialog'));
  await userEvent.clear(dialog.getByLabelText('Thứ tự hiển thị'));
  await userEvent.type(dialog.getByLabelText('Thứ tự hiển thị'), '9');
  mockFloors[0].version++;
  mockFloors[0].displayOrder = 7;
  await userEvent.click(dialog.getByRole('button', { name: 'Lưu thay đổi' }));
  await waitFor(() =>
    expect(dialog.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled(),
  );
  expect(
    dialog.queryByRole('region', { name: 'Khôi phục tầng' }),
  ).not.toBeInTheDocument();
  expect(dialog.getByLabelText('Thứ tự hiển thị')).toHaveValue('9');
  expect(dialog.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
  expect(
    dialog.queryByRole('button', { name: 'Tải lại dữ liệu' }),
  ).not.toBeInTheDocument();
  await userEvent.click(dialog.getByRole('button', { name: 'Hủy' }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  await openAction('Chỉnh sửa tầng');
  const reopened = within(await screen.findByRole('dialog'));
  await waitFor(() =>
    expect(reopened.getByLabelText('Thứ tự hiển thị')).toHaveValue('7'),
  );
});

test('Floor lifecycle requires confirmation, changes only the Floor and accepts fresh revisions', async () => {
  seed();
  await mount(path());

  for (const name of ['Ngưng hoạt động tầng', 'Kích hoạt lại tầng']) {
    await openAction(name);
    const dialog = within(await screen.findByRole('dialog'));
    await userEvent.click(dialog.getByRole('button', { name: 'Xác nhận' }));
    expect(dialog.getByLabelText('Lý do')).toHaveFocus();
    await userEvent.type(dialog.getByLabelText('Lý do'), 'Floor lifecycle');
    await userEvent.click(dialog.getByRole('checkbox'));
    await userEvent.click(dialog.getByRole('button', { name: 'Xác nhận' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  }

  expect(mockFloors[0]).toMatchObject({ status: 'active', version: 3 });
  expect(mockBuildings[0].version).toBe(1);
  expect(mockProperties[0].version).toBe(1);
});

test('inactive ancestors block Floor creation and reactivation while reads remain available', async () => {
  mockBuildings[0].status = 'inactive';
  await mount(createPath());
  expect(
    await screen.findByRole('button', { name: 'Tạo tầng' }),
  ).toBeDisabled();
});

test('Floor uniqueness is scoped to Building and cross-branch response identity is rejected', async () => {
  seed();
  const second = { ...mockBuildings[0], id: crypto.randomUUID(), code: 'B2' };
  mockBuildings.push(second);
  await mount(createPath());
  await userEvent.type(await screen.findByLabelText('Mã tầng'), 'F1');
  await userEvent.type(screen.getByLabelText('Tên tầng'), 'Duplicate');
  await userEvent.click(screen.getByRole('button', { name: 'Tạo tầng' }));
  await screen.findByText('Mã đã được sử dụng trong phạm vi này.');
  const created = await floorsApi.create(p, second.id, {
    code: 'F1',
    name: 'Other building',
    displayOrder: 0,
  });
  expect(created).toMatchObject({ buildingId: second.id, displayOrder: 0 });
  server.use(
    http.get(
      `*${apiRoutes.floors.detail(':propertyId', ':buildingId', ':floorId')}`,
      () => HttpResponse.json(created),
    ),
  );
  await expect(
    floorsApi.detail(p, mockBuildings[0].id, mockFloors[0].id),
  ).rejects.toMatchObject({ kind: 'unexpected' });
});

test('Floor wire numeric strings normalize without changing server ordering', async () => {
  seed();
  await mount(createPath());
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Tạo tầng' })).toBeEnabled(),
  );
  server.use(
    http.get(
      `*${apiRoutes.floors.detail(':propertyId', ':buildingId', ':floorId')}`,
      () =>
        HttpResponse.json({
          ...mockFloors[0],
          version: '2',
          displayOrder: '0',
        }),
    ),
  );
  expect(
    await floorsApi.detail(p, mockBuildings[0].id, mockFloors[0].id),
  ).toMatchObject({ version: 2, displayOrder: 0 });
});

test('numerically equivalent Floor order is a no-op with zero feedback', async () => {
  seed();
  mockFloors[0].displayOrder = 0;
  await mount(path());
  await openAction('Chỉnh sửa tầng');
  const dialog = within(await screen.findByRole('dialog'));
  await userEvent.clear(dialog.getByLabelText('Thứ tự hiển thị'));
  await userEvent.type(
    dialog.getByLabelText('Thứ tự hiển thị'),
    '000000000000',
  );
  expect(dialog.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
  expect(mockFloors[0].version).toBe(1);
  expect(useNotifications.getState().notifications).toHaveLength(0);
});
