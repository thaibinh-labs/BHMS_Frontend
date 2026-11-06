import { within } from '@testing-library/react';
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
  mockBuildings,
  mockFloors,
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

const propertyUrl = `/app/properties/${fixtureIds.propertyA}?propertyId=${fixtureIds.propertyA}`;
const floorId = '40000000-0000-4000-8000-000000000001';

const addFloor = () => {
  const building = mockBuildings[0];
  mockFloors.push({
    id: floorId,
    propertyId: building.propertyId,
    buildingId: building.id,
    code: 'F1',
    name: 'Upper floor',
    status: 'active',
    version: 1,
    displayOrder: 1,
  });

  return building;
};

test('preview is addressable and closes through history without changing the list query', async () => {
  mockRooms.push({ ...room, status: 'available' });
  const router = await mount(`${propertyUrl}&roomStatus=available`);
  const original = router.state.location.search;
  await userEvent.click(
    (await screen.findAllByRole('button', { name: 'Xem nhanh phòng 101' }))[0],
  );
  const preview = await screen.findByRole('dialog', {
    name: 'Xem nhanh phòng 101',
  });
  expect(router.state.location.search).toContain(`roomPreviewId=${roomId}`);
  expect(
    within(preview).getByText('9.223.372.036.854.775.807 ₫'),
  ).toBeInTheDocument();
  expect(within(preview).getByText('Chưa có dữ liệu')).toBeInTheDocument();
  expect(
    within(preview).getByRole('link', { name: 'Mở trang chi tiết' }),
  ).toHaveAttribute('href', expect.not.stringContaining('roomPreviewId'));
  await userEvent.click(
    within(preview).getByRole('button', { name: 'Đóng xem nhanh phòng' }),
  );
  await waitFor(() => expect(router.state.location.search).toBe(original));
  await router.navigate(1);
  expect(
    await screen.findByRole('dialog', { name: 'Xem nhanh phòng 101' }),
  ).toBeInTheDocument();
});

test.each(['invalid', `${roomId}&roomPreviewId=${roomId}`])(
  'invalid preview %s is local and recoverable',
  async (value) => {
    mockRooms.push({ ...room, status: 'available' });
    const reads = vi.fn();
    server.use(
      http.get(
        `*${apiRoutes.rooms.detail(fixtureIds.propertyA, 'invalid')}`,
        () => {
          reads();

          return HttpResponse.json({});
        },
      ),
    );
    const router = await mount(
      `${propertyUrl}&roomStatus=available&roomPreviewId=${value}`,
    );
    const preview = await screen.findByRole('dialog');
    expect(
      within(preview).getByText('Trạng thái xem nhanh phòng không hợp lệ'),
    ).toBeInTheDocument();
    await userEvent.click(
      within(preview).getByRole('button', { name: 'Xóa trạng thái xem nhanh' }),
    );
    expect(await screen.findByText('1 phòng phù hợp')).toBeInTheDocument();
    expect(router.state.location.search).toContain('roomStatus=available');
    expect(router.state.location.search).not.toContain('roomPreviewId');
    expect(reads).not.toHaveBeenCalled();
  },
);

test('pending room text commits atomically with preview and remains after direct close', async () => {
  mockRooms.push({ ...room, status: 'available' });
  const router = await mount(propertyUrl);
  const preview = (
    await screen.findAllByRole('button', { name: 'Xem nhanh phòng 101' })
  )[0];
  await userEvent.type(screen.getByLabelText('Tìm mã phòng'), 'nomatch');
  await userEvent.click(preview);
  await screen.findByRole('dialog', { name: 'Xem nhanh phòng 101' });
  expect(router.state.location.search).toContain('roomQ=nomatch');
  await userEvent.click(
    screen.getByRole('button', { name: 'Đóng xem nhanh phòng' }),
  );
  expect(await screen.findByText('0 phòng phù hợp')).toBeInTheDocument();
  expect(screen.getByLabelText('Tìm mã phòng')).toHaveValue('nomatch');
});

test('drawer editing and lifecycle reuse the versioned form and stay on the same URL', async () => {
  mockRooms.push({ ...room, status: 'available' });
  const router = await mount(`${propertyUrl}&roomPreviewId=${roomId}`);
  const original = router.state.location.search;
  await userEvent.click(
    await screen.findByRole('button', { name: 'Chỉnh sửa phòng' }),
  );
  const form = await screen.findByRole('form', { name: 'Chỉnh sửa phòng' });
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
  await userEvent.clear(
    within(form).getByLabelText('Loại phòng', { exact: true }),
  );
  await userEvent.type(
    within(form).getByLabelText('Loại phòng', { exact: true }),
    'Updated',
  );
  await userEvent.click(
    within(form).getByRole('button', { name: 'Lưu thay đổi' }),
  );
  expect(await screen.findByText('Updated')).toBeInTheDocument();
  expect(mockRooms[0]).toMatchObject({ typeLabel: 'Updated', version: 2 });
  await userEvent.click(
    screen.getByRole('button', { name: 'Ngưng hoạt động' }),
  );
  const lifecycle = await screen.findByRole('form', {
    name: 'Ngưng hoạt động phòng',
  });
  await userEvent.type(
    within(lifecycle).getByLabelText('Lý do'),
    'Synthetic maintenance',
  );
  await userEvent.click(within(lifecycle).getByRole('checkbox'));
  await userEvent.click(
    within(lifecycle).getByRole('button', { name: 'Xác nhận' }),
  );
  await screen.findByRole('button', { name: 'Kích hoạt lại' });
  expect(mockRooms[0]).toMatchObject({ status: 'inactive', version: 3 });
  expect(router.state.location.search).toBe(original);
});

test('dropdown scope selection commits the pending draft without a location sidebar', async () => {
  const building = addFloor();
  const router = await mount(propertyUrl);
  await userEvent.type(await screen.findByLabelText('Tìm mã phòng'), '101');
  expect(
    screen.queryByRole('button', { name: 'Chọn vị trí' }),
  ).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('combobox', { name: 'Tòa nhà' }));
  await userEvent.click(
    await screen.findByRole('option', { name: 'B1 · Tòa nhà A' }),
  );
  await userEvent.click(screen.getByRole('combobox', { name: 'Tầng' }));
  await userEvent.click(
    await screen.findByRole('option', { name: 'F1 · Upper floor' }),
  );
  await waitFor(() =>
    expect(router.state.location.search).toContain(`roomFloorId=${floorId}`),
  );
  expect(router.state.location.search).toContain(
    `roomBuildingId=${building.id}`,
  );
  expect(router.state.location.search).toContain('roomQ=101');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

const fillCreate = async () => {
  await userEvent.click(
    await screen.findByRole('button', { name: 'Tạo phòng' }),
  );
  const dialog = within(
    await screen.findByRole('dialog', { name: 'Tạo phòng' }),
  );
  await userEvent.type(dialog.getByLabelText('Mã phòng'), 'N1');
  await userEvent.type(
    dialog.getByLabelText('Loại phòng', { exact: true }),
    'Standard',
  );
  await userEvent.type(
    dialog.getByLabelText('Giá thuê hiện tại (VND)'),
    '9223372036854775807',
  );
  await userEvent.type(dialog.getByLabelText('Sức chứa'), '2');

  return dialog;
};

test('successive creates retain defaults and reset identity without remounting the dialog', async () => {
  const router = await mount(`${propertyUrl}&roomQ=unmatched`);
  const original = router.state.location.search;
  const dialog = await fillCreate();
  const element = screen.getByRole('dialog');
  await userEvent.click(
    dialog.getByRole('button', { name: 'Lưu và tạo tiếp' }),
  );
  await waitFor(() =>
    expect(dialog.getByLabelText('Mã phòng')).toHaveValue(''),
  );
  expect(screen.getByRole('dialog')).toBe(element);
  expect(dialog.getByLabelText('Mã phòng')).toHaveFocus();
  expect(dialog.getByLabelText('Giá thuê hiện tại (VND)')).toHaveValue(
    '9223372036854775807',
  );
  await userEvent.type(dialog.getByLabelText('Mã phòng'), 'N2');
  await userEvent.click(
    dialog.getByRole('button', { name: 'Lưu và tạo tiếp' }),
  );
  await waitFor(() =>
    expect(dialog.getByLabelText('Mã phòng')).toHaveValue(''),
  );
  await userEvent.type(dialog.getByLabelText('Mã phòng'), 'N3');
  await userEvent.click(dialog.getByRole('button', { name: 'Tạo phòng' }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(mockRooms.map((item) => item.code)).toEqual(['N1', 'N2', 'N3']);
  expect(new Set(mockRooms.map((item) => item.id)).size).toBe(3);
  expect(router.state.location.search).toBe(original);
});

test('continued create read recovery starts the next draft once and never repeats POST', async () => {
  let readable = false;
  const write = vi.fn();
  server.use(
    http.post(`*${apiRoutes.rooms.collection(fixtureIds.propertyA)}`, () => {
      write();

      return HttpResponse.json(room, { status: 201 });
    }),
    http.get(`*${apiRoutes.rooms.detail(fixtureIds.propertyA, roomId)}`, () =>
      readable
        ? HttpResponse.json(room)
        : HttpResponse.json({ code: 'unexpected_error' }, { status: 500 }),
    ),
  );
  await mount(propertyUrl);
  const dialog = await fillCreate();
  await userEvent.click(
    dialog.getByRole('button', { name: 'Lưu và tạo tiếp' }),
  );
  const recovery = await dialog.findByRole('button', {
    name: 'Tải lại dữ liệu đã lưu',
  });
  await waitFor(() => expect(recovery).toBeEnabled());
  expect(
    dialog.getByRole('button', { name: 'Lưu và tạo tiếp' }),
  ).toBeDisabled();
  expect(dialog.getByLabelText('Mã phòng')).toHaveValue('N1');
  readable = true;
  await userEvent.click(recovery);
  await waitFor(() =>
    expect(dialog.getByLabelText('Mã phòng')).toHaveValue(''),
  );
  expect(write).toHaveBeenCalledOnce();
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
});

test('drawer dismissal discards a draft, while browser navigation keeps the existing guard', async () => {
  mockRooms.push({ ...room, status: 'available' });
  const router = await mount(propertyUrl);
  await userEvent.click(
    (await screen.findAllByRole('button', { name: 'Xem nhanh phòng 101' }))[0],
  );
  await userEvent.click(
    await screen.findByRole('button', { name: 'Chỉnh sửa phòng' }),
  );
  await userEvent.type(
    await screen.findByRole('textbox', { name: 'Loại phòng' }),
    ' draft',
  );
  await router.navigate(-1);
  const guard = within(await screen.findByRole('alertdialog'));
  await userEvent.click(guard.getByRole('button', { name: 'Ở lại' }));
  await userEvent.click(
    screen.getByRole('button', { name: 'Đóng xem nhanh phòng' }),
  );
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(mockRooms[0].typeLabel).toBe('Standard');
});

test('a read-only preview has no mutation actions', async () => {
  mockRooms.push({ ...room, status: 'available' });
  await mount(`${propertyUrl}&roomPreviewId=${roomId}`, 'cashier');
  const preview = within(
    await screen.findByRole('dialog', { name: 'Xem nhanh phòng 101' }),
  );
  expect(preview.getByText('Standard')).toBeInTheDocument();
  expect(
    preview.queryByRole('button', { name: 'Chỉnh sửa phòng' }),
  ).not.toBeInTheDocument();
  expect(
    preview.queryByRole('button', { name: 'Ngưng hoạt động' }),
  ).not.toBeInTheDocument();
});

test('occupied previews do not offer a generic lifecycle status change', async () => {
  mockRooms.push({ ...room, status: 'occupied' });
  await mount(`${propertyUrl}&roomPreviewId=${roomId}`);
  const preview = within(
    await screen.findByRole('dialog', { name: 'Xem nhanh phòng 101' }),
  );
  expect(
    preview.queryByRole('button', { name: 'Ngưng hoạt động' }),
  ).not.toBeInTheDocument();
  expect(
    preview.queryByRole('button', { name: 'Kích hoạt lại' }),
  ).not.toBeInTheDocument();
});

test('continuation retains an explicitly cleared location instead of restoring the original scope', async () => {
  const building = addFloor();
  await mount(
    `${propertyUrl}&roomBuildingId=${building.id}&roomFloorId=${floorId}`,
  );
  const create = await screen.findByRole('button', { name: 'Tạo phòng' });
  await waitFor(() => expect(create).toBeEnabled());
  const dialog = await fillCreate();
  await userEvent.click(dialog.getByRole('radio', { name: /Phòng độc lập/ }));
  await userEvent.click(
    dialog.getByRole('button', { name: 'Lưu và tạo tiếp' }),
  );
  await waitFor(() =>
    expect(dialog.getByLabelText('Mã phòng')).toHaveValue(''),
  );
  expect(dialog.getByRole('radio', { name: /Phòng độc lập/ })).toBeChecked();
  expect(mockRooms[0].buildingId).toBeNull();
  expect(mockRooms[0].floorId).toBeNull();
});

test('a late detail response cannot replace another preview identity', async () => {
  const otherId = '123e4567-e89b-42d3-a456-426614174002';
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  const requested = vi.fn();
  server.use(
    http.get(
      `*${apiRoutes.rooms.detail(fixtureIds.propertyA, roomId)}`,
      async () => {
        requested();
        await pending;

        return HttpResponse.json({ ...room, typeLabel: 'Old identity' });
      },
    ),
    http.get(`*${apiRoutes.rooms.detail(fixtureIds.propertyA, otherId)}`, () =>
      HttpResponse.json({
        ...room,
        id: otherId,
        code: 'OTHER',
        typeLabel: 'Current identity',
      }),
    ),
  );
  const router = await mount(`${propertyUrl}&roomPreviewId=${roomId}`);
  await waitFor(() => expect(requested).toHaveBeenCalled());
  await router.navigate(`${propertyUrl}&roomPreviewId=${otherId}`);
  const preview = within(
    await screen.findByRole('dialog', { name: 'Xem nhanh phòng OTHER' }),
  );
  expect(preview.getByText('Current identity')).toBeInTheDocument();
  release();
  await waitFor(() =>
    expect(preview.queryByText('Old identity')).not.toBeInTheDocument(),
  );
});

test('a stale embedded edit preserves its draft and blocks another write', async () => {
  mockRooms.push({ ...room, status: 'available' });
  const write = vi.fn();
  server.use(
    http.put(`*${apiRoutes.rooms.detail(fixtureIds.propertyA, roomId)}`, () => {
      write();

      return HttpResponse.json(
        { code: 'concurrency_conflict' },
        { status: 409 },
      );
    }),
  );
  await mount(`${propertyUrl}&roomPreviewId=${roomId}`);
  await userEvent.click(
    await screen.findByRole('button', { name: 'Chỉnh sửa phòng' }),
  );
  const input = await screen.findByRole('textbox', {
    name: 'Loại phòng',
  });
  await userEvent.type(input, ' draft');
  await userEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
  await waitFor(() => expect(write).toHaveBeenCalledOnce());
  expect(input).toHaveValue('Standard draft');
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled(),
  );
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
});

test('an uncertain create response never enables continuation or repeats its write', async () => {
  const write = vi.fn();
  server.use(
    http.post(`*${apiRoutes.rooms.collection(fixtureIds.propertyA)}`, () => {
      write();

      return HttpResponse.json({ id: roomId }, { status: 201 });
    }),
  );
  await mount(propertyUrl);
  const dialog = await fillCreate();
  await userEvent.click(
    dialog.getByRole('button', { name: 'Lưu và tạo tiếp' }),
  );
  await waitFor(() => expect(write).toHaveBeenCalledOnce());
  await waitFor(() =>
    expect(
      dialog.getByRole('button', { name: 'Lưu và tạo tiếp' }),
    ).toBeDisabled(),
  );
  expect(dialog.getByLabelText('Mã phòng')).toHaveValue('N1');
});

test('history opening a preview dismisses an untouched creation overlay instead of stacking forms', async () => {
  mockRooms.push({ ...room, status: 'available' });
  const router = await mount(propertyUrl);
  await userEvent.click(
    await screen.findByRole('button', { name: 'Tạo phòng' }),
  );
  expect(
    await screen.findByRole('dialog', { name: 'Tạo phòng' }),
  ).toBeInTheDocument();
  await router.navigate(`${propertyUrl}&roomPreviewId=${roomId}`);
  expect(
    await screen.findByRole('dialog', { name: 'Xem nhanh phòng 101' }),
  ).toBeInTheDocument();
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
  await userEvent.click(
    screen.getByRole('button', { name: 'Đóng xem nhanh phòng' }),
  );
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
});

test('a direct preview closes with replace and retains its committed criteria', async () => {
  mockRooms.push({ ...room, status: 'available' });
  const router = await mount(
    `${propertyUrl}&roomStatus=available&roomPreviewId=${roomId}`,
  );
  await screen.findByRole('dialog', { name: 'Xem nhanh phòng 101' });
  await userEvent.click(
    screen.getByRole('button', { name: 'Đóng xem nhanh phòng' }),
  );
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(router.state.historyAction).toBe('REPLACE');
  expect(router.state.location.search).toContain('roomStatus=available');
  expect(router.state.location.search).not.toContain('roomPreviewId');
});

test('double clicking continuation cannot create the submitted Room twice', async () => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  const write = vi.fn();
  server.use(
    http.post(
      `*${apiRoutes.rooms.collection(fixtureIds.propertyA)}`,
      async () => {
        write();
        await pending;
        mockRooms.push({ ...room, code: 'N1', status: 'available' });

        return HttpResponse.json({ ...room, code: 'N1' }, { status: 201 });
      },
    ),
  );
  await mount(propertyUrl);
  const dialog = await fillCreate();
  await userEvent.dblClick(
    dialog.getByRole('button', { name: 'Lưu và tạo tiếp' }),
  );
  await waitFor(() => expect(write).toHaveBeenCalledOnce());
  expect(
    dialog.getByRole('button', { name: 'Lưu và tạo tiếp' }),
  ).toBeDisabled();
  release();
  await waitFor(() =>
    expect(dialog.getByLabelText('Mã phòng')).toHaveValue(''),
  );
  expect(write).toHaveBeenCalledOnce();
  expect(mockRooms).toHaveLength(1);
});

test('embedded Floor creation uses the same Sheet and preserves the Room edit draft', async () => {
  const building = addFloor();
  mockRooms.push({
    ...room,
    buildingId: building.id,
    floorId,
    status: 'available',
  });
  await mount(`${propertyUrl}&roomPreviewId=${roomId}`);
  await userEvent.click(
    await screen.findByRole('button', { name: 'Chỉnh sửa phòng' }),
  );
  const type = await screen.findByRole('textbox', {
    name: 'Loại phòng',
  });
  await userEvent.clear(type);
  await userEvent.type(type, 'Kept draft');
  await userEvent.click(
    screen.getByRole('button', { name: 'Thêm tầng cho tòa nhà này' }),
  );
  const floor = within(await screen.findByRole('dialog', { name: 'Tạo tầng' }));
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
  await userEvent.type(floor.getByLabelText('Mã tầng'), 'DISCARD');
  await userEvent.click(floor.getByRole('button', { name: 'Hủy' }));
  expect(
    await screen.findByRole('textbox', { name: 'Loại phòng' }),
  ).toHaveValue('Kept draft');
  expect(screen.getAllByRole('dialog')).toHaveLength(1);
  expect(screen.getByRole('combobox', { name: 'Tầng' })).toHaveTextContent(
    'Upper floor',
  );
});
