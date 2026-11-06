import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';

import PropertiesRoute from '@/app/routes/app/properties';
import AppRoot from '@/app/routes/app/root';
import { apiRoutes } from '@/lib/api-routes';
import { createHttpSessionPort } from '@/lib/session/http-session-port';
import { tokenStore } from '@/lib/session/token-store';
import {
  fixtureIds,
  resetAccessFixtures,
  mockRooms,
} from '@/testing/mocks/access-fixtures';
import { resetMockSession } from '@/testing/mocks/handlers';
import { server } from '@/testing/mocks/server';
import { render, screen, userEvent, waitFor } from '@/testing/test-utils';

const roomId = '123e4567-e89b-42d3-a456-426614174001';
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

const room = {
  id: roomId,
  propertyId: fixtureIds.propertyA,
  buildingId: null,
  floorId: null,
  code: '101',
  typeLabel: 'Standard',
  area: null,
  currentRentalAmount: '9223372036854775807',
  capacity: 2,
  status: 'available',
  version: 1,
  propertyCode: 'P',
  propertyName: 'Property',
  buildingCode: null,
  buildingName: null,
  floorCode: null,
  floorName: null,
  currentOccupantCount: null,
};

beforeEach(() => {
  resetMockSession();
  resetAccessFixtures();
  tokenStore.clear();
  sessionStorage.clear();
});

afterEach(() => tokenStore.clear());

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
  render(<RouterProvider router={router} />);

  return router;
};

test('read-only users browse embedded rooms without creation commands', async () => {
  mockRooms.push({ ...room, status: 'available' });
  await mount(
    `/app/properties/${fixtureIds.propertyA}?propertyId=${fixtureIds.propertyA}`,
    'cashier',
  );
  expect(
    (await screen.findAllByRole('link', { name: /101 · Standard/ })).length,
  ).toBeGreaterThan(0);
  expect(
    screen.queryByRole('button', { name: 'Tạo phòng' }),
  ).not.toBeInTheDocument();
});

test('Room directory displays exact rent and links to a scoped detail', async () => {
  server.use(
    http.get(`*${apiRoutes.rooms.collection(fixtureIds.propertyA)}`, () =>
      HttpResponse.json({
        items: [room],
        totalCount: 1,
        page: 1,
        pageSize: 20,
      }),
    ),
  );
  await mount(
    `/app/properties/${fixtureIds.propertyA}/rooms?propertyId=${fixtureIds.propertyA}`,
  );
  expect(
    (await screen.findAllByText('9.223.372.036.854.775.807 ₫')).length,
  ).toBeGreaterThan(0);
  expect(
    screen.getAllByRole('link', { name: /101 · Standard/ })[0],
  ).toHaveAttribute('href', expect.stringContaining(`/rooms/${roomId}`));
  expect(screen.getByText('Chưa có dữ liệu')).toBeInTheDocument();
});

test('contradictory Property scope blocks Room requests', async () => {
  const read = vi.fn();
  server.use(
    http.get(`*${apiRoutes.rooms.collection(fixtureIds.propertyA)}`, () => {
      read();

      return HttpResponse.json({
        items: [],
        totalCount: 0,
        page: 1,
        pageSize: 20,
      });
    }),
  );
  await mount(
    `/app/properties/${fixtureIds.propertyA}/rooms?propertyId=${fixtureIds.propertyB}`,
  );
  expect(
    await screen.findByText('Phạm vi hoặc quyền thực hiện không hợp lệ.'),
  ).toBeInTheDocument();
  expect(read).not.toHaveBeenCalled();
});

test('Room create rejects invalid inputs before any write', async () => {
  const write = vi.fn();
  server.use(
    http.get(`*${apiRoutes.rooms.collection(fixtureIds.propertyA)}`, () =>
      HttpResponse.json({ items: [], totalCount: 0, page: 1, pageSize: 20 }),
    ),
    http.post(`*${apiRoutes.rooms.collection(fixtureIds.propertyA)}`, () => {
      write();

      return HttpResponse.json(room, { status: 201 });
    }),
  );
  await mount(
    `/app/properties/${fixtureIds.propertyA}/rooms?propertyId=${fixtureIds.propertyA}`,
  );
  await userEvent.click(
    await screen.findByRole('button', { name: 'Tạo phòng' }),
  );
  await userEvent.click(
    screen.getByRole('button', { name: 'Tạo phòng', hidden: false }),
  );
  await waitFor(() =>
    expect(screen.getByLabelText('Mã phòng')).toHaveAccessibleDescription(
      'Thông tin này là bắt buộc.',
    ),
  );
  expect(write).not.toHaveBeenCalled();
});

test('Room lifecycle sends the fresh version and reason once', async () => {
  let current = { ...room };
  const write = vi.fn();
  server.use(
    http.get(`*${apiRoutes.rooms.detail(fixtureIds.propertyA, roomId)}`, () =>
      HttpResponse.json(current),
    ),
    http.post(
      `*${apiRoutes.rooms.deactivate(fixtureIds.propertyA, roomId)}`,
      async ({ request }) => {
        write(await request.json());
        current = { ...current, status: 'inactive', version: 2 };

        return HttpResponse.json(current);
      },
    ),
  );
  await mount(
    `/app/properties/${fixtureIds.propertyA}/rooms/${roomId}?propertyId=${fixtureIds.propertyA}`,
  );
  await userEvent.click(
    await screen.findByRole('button', { name: /Thêm thao tác trang/ }),
  );
  await userEvent.click(
    await screen.findByRole('menuitem', { name: 'Ngưng hoạt động' }),
  );
  await userEvent.type(await screen.findByLabelText('Lý do'), 'Repair');
  await userEvent.click(screen.getByRole('checkbox', { name: /Tôi xác nhận/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Xác nhận' }));
  await waitFor(() => expect(write).toHaveBeenCalledOnce());
  expect(write).toHaveBeenCalledWith({ reason: 'Repair', version: 1 });
  expect(await screen.findByText('Ngưng hoạt động')).toBeInTheDocument();
});

test('creates a Room with exact rent and refreshes the directory', async () => {
  let created = false;
  const write = vi.fn();
  server.use(
    http.get(`*${apiRoutes.rooms.collection(fixtureIds.propertyA)}`, () =>
      HttpResponse.json({
        items: created ? [room] : [],
        totalCount: created ? 1 : 0,
        page: 1,
        pageSize: 20,
      }),
    ),
    http.get(`*${apiRoutes.rooms.detail(fixtureIds.propertyA, roomId)}`, () =>
      HttpResponse.json(room),
    ),
    http.post(
      `*${apiRoutes.rooms.collection(fixtureIds.propertyA)}`,
      async ({ request }) => {
        write(await request.json());
        created = true;

        return HttpResponse.json(room, { status: 201 });
      },
    ),
  );
  await mount(
    `/app/properties/${fixtureIds.propertyA}/rooms?propertyId=${fixtureIds.propertyA}`,
  );
  await userEvent.click(
    await screen.findByRole('button', { name: 'Tạo phòng' }),
  );
  await userEvent.type(screen.getByLabelText('Mã phòng'), '101');
  await userEvent.type(
    screen.getByRole('textbox', { name: 'Loại phòng' }),
    'Standard',
  );
  await userEvent.type(
    screen.getByLabelText('Giá thuê hiện tại (VND)'),
    '9223372036854775807',
  );
  await userEvent.type(screen.getByLabelText('Sức chứa'), '2');
  await userEvent.click(screen.getByRole('button', { name: 'Tạo phòng' }));
  await waitFor(() => expect(write).toHaveBeenCalledOnce());
  expect(write).toHaveBeenCalledWith(
    expect.objectContaining({
      code: '101',
      currentRentalAmount: '9223372036854775807',
      capacity: 2,
      buildingId: null,
      floorId: null,
      status: 'available',
    }),
  );
  expect(
    screen.queryByRole('link', { name: 'Xem phòng vừa tạo' }),
  ).not.toBeInTheDocument();
});

test('stale Room edits keep the draft and block another write', async () => {
  const write = vi.fn();
  server.use(
    http.get(`*${apiRoutes.rooms.detail(fixtureIds.propertyA, roomId)}`, () =>
      HttpResponse.json(room),
    ),
    http.put(`*${apiRoutes.rooms.detail(fixtureIds.propertyA, roomId)}`, () => {
      write();

      return HttpResponse.json(
        { code: 'concurrency_conflict', title: 'Conflict' },
        { status: 409 },
      );
    }),
  );
  await mount(
    `/app/properties/${fixtureIds.propertyA}/rooms/${roomId}?propertyId=${fixtureIds.propertyA}`,
  );
  await userEvent.click(
    await screen.findByRole('button', { name: 'Chỉnh sửa phòng' }),
  );
  const name = await screen.findByRole('textbox', {
    name: 'Loại phòng',
  });
  await userEvent.clear(name);
  await userEvent.type(name, 'Changed');
  await userEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
  await waitFor(() => expect(write).toHaveBeenCalledOnce());
  expect(name).toHaveValue('Changed');
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled(),
  );
});
