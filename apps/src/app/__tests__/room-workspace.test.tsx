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

test('open Buildings auto-select independently, retain Floors on collapse and restore through history', async () => {
  const building = addFloor();
  const second = {
    ...building,
    id: '30000000-0000-4000-8000-000000000002',
    code: 'B2',
    name: 'Second Building',
  };
  const upper = {
    ...mockFloors[0],
    id: '40000000-0000-4000-8000-000000000002',
    code: 'F2',
    name: 'Second Floor',
    displayOrder: 2,
  };
  const other = {
    ...mockFloors[0],
    id: '40000000-0000-4000-8000-000000000003',
    buildingId: second.id,
    code: 'OTHER',
    name: 'Other Floor',
  };
  mockBuildings.push(second);
  mockFloors.push(upper, other);
  for (const [index, floor] of [mockFloors[0], upper, other].entries())
    mockRooms.push({
      ...room,
      id: `60000000-0000-4000-8000-00000000000${index}`,
      code: `BRANCH${index}`,
      status: 'available',
      buildingId: floor.buildingId,
      floorId: floor.id,
    });
  const requests: URL[] = [];

  const record = ({ request }: { request: Request }) =>
    requests.push(new URL(request.url));

  server.events.on('request:start', record);

  try {
    const router = await mount(`${propertyUrl}&tab=structure&roomQ=KEEP`);
    const firstToggle = await screen.findByRole('button', {
      name: `${building.code} · ${building.name}`,
    });
    const secondToggle = screen.getByRole('button', {
      name: `${second.code} · ${second.name}`,
    });
    expect(requests.some((url) => url.pathname.includes('/floors'))).toBe(
      false,
    );
    await userEvent.click(firstToggle);
    const first = within(
      await screen.findByRole('region', {
        name: `${building.code} · ${building.name}`,
      }),
    );
    await first.findByRole('link', { name: /Phòng BRANCH0/ });
    expect(
      requests.some((url) => url.pathname.includes(`${second.id}/floors`)),
    ).toBe(false);
    await userEvent.click(first.getByRole('combobox', { name: 'Chọn tầng' }));
    await userEvent.click(
      await screen.findByRole('option', { name: 'F2 · Second Floor' }),
    );
    await first.findByRole('link', { name: /Phòng BRANCH1/ });
    await userEvent.click(secondToggle);
    const secondBranch = within(
      await screen.findByRole('region', {
        name: `${second.code} · ${second.name}`,
      }),
    );
    await secondBranch.findByRole('link', { name: /Phòng BRANCH2/ });
    expect(firstToggle).toHaveAttribute('aria-expanded', 'true');
    expect(secondToggle).toHaveAttribute('aria-expanded', 'true');
    expect(
      first.getByRole('combobox', { name: 'Chọn tầng' }),
    ).toHaveTextContent('Second Floor');
    const both = router.state.location.search;
    await userEvent.click(firstToggle);
    expect(firstToggle).toHaveAttribute('aria-expanded', 'false');
    expect(
      secondBranch.getByRole('link', { name: /Phòng BRANCH2/ }),
    ).toBeInTheDocument();
    await router.navigate(-1);
    await first.findByRole('link', { name: /Phòng BRANCH1/ });
    expect(router.state.location.search).toBe(both);
    await router.navigate(1);
    await waitFor(() =>
      expect(firstToggle).toHaveAttribute('aria-expanded', 'false'),
    );
    await userEvent.click(firstToggle);
    await first.findByRole('link', { name: /Phòng BRANCH1/ });
    expect(secondToggle).toHaveAttribute('aria-expanded', 'true');
    expect(router.state.location.search).toContain('roomQ=KEEP');
    expect(
      requests
        .filter(
          (url) =>
            url.pathname.endsWith('/rooms') && url.searchParams.has('floorId'),
        )
        .every((url) => url.searchParams.get('pageSize') === '20'),
    ).toBe(true);
  } finally {
    server.events.removeListener('request:start', record);
  }
});

test('a valid deep-linked Floor is preserved while a missing Floor recovers to the first displayed Floor', async () => {
  const building = addFloor();
  const later = {
    ...mockFloors[0],
    id: '40000000-0000-4000-8000-000000000002',
    code: 'F2',
    name: 'Later Floor',
    displayOrder: 2,
  };
  mockFloors.push(later);
  const router = await mount(
    `${propertyUrl}&tab=structure&structureBuildingId=${building.id}&structureFloorId=${later.id}`,
  );
  const control = await screen.findByRole('combobox', { name: 'Chọn tầng' });
  await waitFor(() => expect(control).toHaveTextContent('Later Floor'));
  expect(router.state.location.search).toContain(
    `structureFloorId=${later.id}`,
  );
  await router.navigate(
    `${propertyUrl}&tab=structure&structureBuildingId=${building.id}&structureFloorId=40000000-0000-4000-8000-000000000099`,
  );
  await waitFor(() =>
    expect(router.state.location.search).toContain(
      `structureFloorId=${floorId}`,
    ),
  );
  await waitFor(() => expect(control).toHaveTextContent('Upper floor'));
});

test('simultaneously restored branches merge automatic selections and isolate server Floor filters', async () => {
  const building = addFloor();
  const second = {
    ...building,
    id: '30000000-0000-4000-8000-000000000002',
    code: 'B2',
    name: 'Second Building',
  };
  const other = {
    ...mockFloors[0],
    id: '40000000-0000-4000-8000-000000000003',
    buildingId: second.id,
    code: 'OTHER',
    name: 'Other Floor',
  };
  mockBuildings.push(second);
  mockFloors.push(other);
  const branches = encodeURIComponent(
    JSON.stringify(
      [building, second].map((item) => ({ buildingId: item.id, open: true })),
    ),
  );
  const router = await mount(
    `${propertyUrl}&tab=structure&structureBranches=${branches}`,
  );
  await waitFor(() =>
    expect(
      JSON.parse(
        new URLSearchParams(router.state.location.search).get(
          'structureBranches',
        )!,
      ),
    ).toEqual(
      expect.arrayContaining([
        { buildingId: building.id, open: true, floorId },
        { buildingId: second.id, open: true, floorId: other.id },
      ]),
    ),
  );
  expect(
    new URLSearchParams(router.state.location.search).has(
      'structureBuildingId',
    ),
  ).toBe(false);
  const first = within(
    screen.getByRole('region', { name: `${building.code} · ${building.name}` }),
  );
  const secondBranch = within(
    screen.getByRole('region', { name: `${second.code} · ${second.name}` }),
  );
  await userEvent.click(first.getByRole('combobox', { name: 'Chọn tầng' }));
  await userEvent.type(
    await screen.findByRole('combobox', { name: 'Tìm chọn tầng' }),
    'Upper',
  );
  await waitFor(() =>
    expect(router.state.location.search).toContain('structureFloorQ=Upper'),
  );
  await userEvent.keyboard('{Escape}');
  await userEvent.click(
    secondBranch.getByRole('combobox', { name: 'Chọn tầng' }),
  );
  expect(
    await screen.findByRole('combobox', { name: 'Tìm chọn tầng' }),
  ).toHaveValue('');
  expect(
    await screen.findByRole('option', { name: 'OTHER · Other Floor' }),
  ).toBeInTheDocument();
  await userEvent.keyboard('{Escape}');
  await userEvent.click(first.getByRole('combobox', { name: 'Chọn tầng' }));
  expect(
    await screen.findByRole('combobox', { name: 'Tìm chọn tầng' }),
  ).toHaveValue('Upper');
});

test('Building-context creation rejects a missing Floor without losing the draft or sending POST', async () => {
  const building = addFloor();
  let posts = 0;
  server.use(
    http.post(`*${apiRoutes.rooms.collection(fixtureIds.propertyA)}`, () => {
      posts += 1;

      return HttpResponse.json({}, { status: 400 });
    }),
  );
  await mount(`${propertyUrl}&roomBuildingId=${building.id}`);
  const create = await screen.findByRole('button', { name: 'Tạo phòng' });
  await waitFor(() => expect(create).toBeEnabled());
  await userEvent.click(create);
  const dialog = within(
    await screen.findByRole('dialog', { name: 'Tạo phòng' }),
  );
  await userEvent.type(dialog.getByLabelText('Mã phòng'), 'KEEP');
  await userEvent.type(dialog.getByLabelText('Loại phòng'), 'Standard');
  await userEvent.type(
    dialog.getByLabelText('Giá thuê hiện tại (VND)'),
    '9223372036854775807',
  );
  await userEvent.type(dialog.getByLabelText('Sức chứa'), '2');
  await userEvent.click(dialog.getByRole('button', { name: 'Tạo phòng' }));
  expect(
    await dialog.findByText(
      'Chọn đầy đủ tòa nhà và tầng, hoặc chọn phòng độc lập.',
    ),
  ).toBeInTheDocument();
  expect(dialog.getByRole('combobox', { name: 'Tầng' })).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  expect(dialog.getByLabelText('Mã phòng')).toHaveValue('KEEP');
  expect(dialog.getByLabelText('Giá thuê hiện tại (VND)')).toHaveValue(
    '9223372036854775807',
  );
  expect(posts).toBe(0);
});

test('Structure selections and searches use isolated URL state and browser history', async () => {
  const building = addFloor();
  const filtered = vi.fn();

  const onResponse = ({ request }: { request: Request }) => {
    const url = new URL(request.url);

    if (
      url.pathname ===
        apiRoutes.floors.collection(fixtureIds.propertyA, building.id) &&
      url.searchParams.get('search') === 'Upper'
    ) {
      filtered();
      server.events.removeListener('response:mocked', onResponse);
    }
  };

  server.events.on('response:mocked', onResponse);
  const router = await mount(`${propertyUrl}&tab=structure&roomQ=101`);
  await userEvent.click(
    await screen.findByRole('button', {
      name: `${building.code} · ${building.name}`,
    }),
  );
  const floorControl = await screen.findByRole('combobox', {
    name: 'Chọn tầng',
  });
  const buildingInput = screen.getByLabelText('Tìm tòa nhà');
  expect(buildingInput.id).not.toBe(floorControl.id);
  await userEvent.type(buildingInput, building.code);
  await waitFor(() =>
    expect(router.state.location.search).toContain(
      `structureBuildingQ=${building.code}`,
    ),
  );
  await userEvent.click(
    await screen.findByRole('combobox', { name: 'Chọn tầng' }),
  );
  await userEvent.type(
    await screen.findByRole('combobox', { name: 'Tìm chọn tầng' }),
    'Upper',
  );
  await waitFor(() =>
    expect(router.state.location.search).toContain('structureFloorQ=Upper'),
  );
  await waitFor(() => expect(filtered).toHaveBeenCalled());
  await userEvent.click(
    await screen.findByRole('option', { name: 'F1 · Upper floor' }),
  );
  await waitFor(() =>
    expect(router.state.location.search).toContain(
      `structureFloorId=${floorId}`,
    ),
  );
  expect(router.state.location.search).toContain('roomQ=101');
  await userEvent.click(screen.getByRole('tab', { name: 'Tất cả phòng' }));
  expect(await screen.findByLabelText('Tìm mã phòng')).toHaveValue('101');
  await router.navigate(-1);
  expect(
    await screen.findByRole('combobox', { name: 'Chọn tầng' }),
  ).toHaveTextContent('Upper floor');
});

test('workspace creation uses applied location and retains URL after a filtered-out create', async () => {
  const building = addFloor();
  const router = await mount(
    `${propertyUrl}&roomBuildingId=${building.id}&roomFloorId=${floorId}&roomQ=nomatch`,
  );
  const open = await screen.findByRole('button', { name: 'Tạo phòng' });
  await waitFor(() => expect(open).toBeEnabled());
  const before = router.state.location.search;
  await userEvent.click(open);
  const dialog = within(
    await screen.findByRole('dialog', { name: 'Tạo phòng' }),
  );
  expect(dialog.getByRole('combobox', { name: 'Tòa nhà' })).toHaveTextContent(
    building.name,
  );
  expect(dialog.getByRole('combobox', { name: 'Tầng' })).toHaveTextContent(
    'Upper floor',
  );
  await userEvent.type(dialog.getByLabelText('Mã phòng'), 'NEW');
  await userEvent.type(dialog.getByLabelText('Loại phòng'), 'Standard');
  await userEvent.type(
    dialog.getByLabelText('Giá thuê hiện tại (VND)'),
    '9223372036854775807',
  );
  await userEvent.type(dialog.getByLabelText('Sức chứa'), '2');
  await userEvent.click(dialog.getByRole('button', { name: 'Tạo phòng' }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(router.state.location.search).toBe(before);
  expect(mockRooms.find((item) => item.code === 'NEW')).toMatchObject({
    buildingId: building.id,
    floorId,
    currentRentalAmount: '9223372036854775807',
  });
  expect(
    screen.queryByRole('link', { name: 'Xem phòng vừa tạo' }),
  ).not.toBeInTheDocument();
  expect(screen.getByText('0 phòng phù hợp')).toBeInTheDocument();
});

test('Structure opens Floor Detail for versioned edit/lifecycle and preserves its return context', async () => {
  const building = addFloor();
  const router = await mount(
    `${propertyUrl}&tab=structure&structureBuildingId=${building.id}&structureFloorId=${floorId}`,
  );
  const detail = await screen.findByRole('link', { name: 'Chi tiết tầng F1' });
  expect(
    screen.queryByRole('button', { name: 'Chỉnh sửa tầng' }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: 'Thêm thao tác tầng F1' }),
  ).not.toBeInTheDocument();
  const original = router.state.location.search;
  await userEvent.click(detail);
  await userEvent.click(
    await screen.findByRole('button', { name: 'Chỉnh sửa tầng' }),
  );
  const editor = within(
    await screen.findByRole('dialog', { name: 'Chỉnh sửa tầng' }),
  );
  await userEvent.clear(editor.getByLabelText('Tên tầng'));
  await userEvent.type(editor.getByLabelText('Tên tầng'), 'Edited floor');
  await userEvent.click(editor.getByRole('button', { name: 'Lưu thay đổi' }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(mockFloors[0]).toMatchObject({ name: 'Edited floor', version: 2 });
  await userEvent.click(
    screen.getByRole('button', { name: 'Thêm thao tác trang' }),
  );
  await userEvent.click(
    await screen.findByRole('menuitem', { name: 'Ngưng hoạt động tầng' }),
  );
  const lifecycle = within(
    await screen.findByRole('dialog', { name: 'Ngưng hoạt động tầng' }),
  );
  await userEvent.type(lifecycle.getByLabelText('Lý do'), 'Synthetic closure');
  await userEvent.click(lifecycle.getByRole('checkbox'));
  await userEvent.click(lifecycle.getByRole('button', { name: 'Xác nhận' }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(mockFloors[0]).toMatchObject({ status: 'inactive', version: 3 });
  await router.navigate(-1);
  await screen.findByRole('link', { name: 'Chi tiết tầng F1' });
  expect(router.state.location.search).toBe(original);
});

test('committed create recovery retries reads without replaying its POST', async () => {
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
  await userEvent.click(
    await screen.findByRole('button', { name: 'Tạo phòng' }),
  );
  const dialog = within(
    await screen.findByRole('dialog', { name: 'Tạo phòng' }),
  );
  await userEvent.type(dialog.getByLabelText('Mã phòng'), '101');
  await userEvent.type(dialog.getByLabelText('Loại phòng'), 'Standard');
  await userEvent.type(dialog.getByLabelText('Giá thuê hiện tại (VND)'), '100');
  await userEvent.type(dialog.getByLabelText('Sức chứa'), '2');
  await userEvent.click(dialog.getByRole('button', { name: 'Tạo phòng' }));
  const recovery = await screen.findByRole('button', {
    name: 'Tải lại dữ liệu đã lưu',
  });
  await waitFor(() => expect(recovery).toBeEnabled());
  expect(dialog.getByRole('button', { name: 'Tạo phòng' })).toBeDisabled();
  readable = true;
  await userEvent.click(recovery);
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(write).toHaveBeenCalledOnce();
});

test('configuration pages open the scoped workspace instead of mounting room queries', async () => {
  const building = addFloor();
  const reads = vi.fn();
  server.use(
    http.get(`*${apiRoutes.rooms.collection(fixtureIds.propertyA)}`, () => {
      reads();

      return HttpResponse.json({
        items: [],
        totalCount: 0,
        page: 1,
        pageSize: 20,
      });
    }),
  );
  const router = await mount(
    `/app/properties/${fixtureIds.propertyA}/buildings/${building.id}/floors/${floorId}?propertyId=${fixtureIds.propertyA}&roomStatus=available`,
  );
  const view = await screen.findByRole('link', {
    name: 'Xem phòng',
  });
  expect(reads).not.toHaveBeenCalled();
  await userEvent.click(view);
  await waitFor(() =>
    expect(router.state.location.search).toContain(`roomFloorId=${floorId}`),
  );
  expect(router.state.location.search).toContain('roomStatus=available');
  await waitFor(() => expect(reads).toHaveBeenCalledOnce());
});

test('Structure keeps malformed legacy state local without changing Rooms criteria', async () => {
  const building = addFloor();
  const router = await mount(
    `${propertyUrl}&tab=structure&structureBuildingId=${building.id}&q=nomatch&floorPage=invalid&roomStatus=available`,
  );
  expect(
    await screen.findByText('Trạng thái cấu trúc không hợp lệ.'),
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole('tab', { name: 'Tất cả phòng' }));
  expect(
    await screen.findByRole('combobox', { name: 'Trạng thái phòng' }),
  ).toHaveTextContent('Sẵn sàng cho thuê');
  expect(router.state.location.search).toContain('floorPage=invalid');
});

test('location choices load bounded pages on demand and retain options after a later-page failure', async () => {
  const base = mockBuildings[0];
  for (let index = 1; index <= 120; index++)
    mockBuildings.push({
      ...base,
      id: `30000000-0000-4000-8000-${String(index + 100).padStart(12, '0')}`,
      code: `LOC${String(index).padStart(3, '0')}`,
      name: `Location ${index}`,
    });
  const reads = vi.fn();
  let failNext = true;
  server.use(
    http.get(
      `*${apiRoutes.buildings.collection(fixtureIds.propertyA)}`,
      ({ request }) => {
        const params = new URL(request.url).searchParams;
        const page = Number(params.get('page'));
        const pageSize = Number(params.get('pageSize'));
        reads({ page, pageSize, search: params.get('search') });

        if (page === 2 && failNext) {
          failNext = false;

          return HttpResponse.json(
            { code: 'validation_failed' },
            { status: 400 },
          );
        }

        const query = (params.get('search') ?? '').toLowerCase();
        const items = mockBuildings.filter(
          (item) =>
            item.propertyId === fixtureIds.propertyA &&
            `${item.code} ${item.name}`.toLowerCase().includes(query),
        );

        return HttpResponse.json({
          items: items.slice((page - 1) * pageSize, page * pageSize),
          totalCount: items.length,
          page,
          pageSize,
        });
      },
    ),
  );
  await mount(propertyUrl);
  const picker = await screen.findByRole('combobox', {
    name: 'Tòa nhà',
  });
  expect(reads).not.toHaveBeenCalled();
  await userEvent.click(picker);
  await screen.findByRole('option', { name: 'LOC001 · Location 1' });
  expect(reads).toHaveBeenCalledOnce();
  expect(reads).toHaveBeenCalledWith({
    page: 1,
    pageSize: 50,
    search: '',
  });
  await userEvent.click(screen.getByRole('button', { name: 'Tải thêm' }));
  await screen.findByText('Không thể tải thêm vị trí.');
  expect(
    screen.getByRole('option', { name: 'LOC001 · Location 1' }),
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Thử tải thêm' }));
  await screen.findByRole('option', { name: 'LOC099 · Location 99' });
  await userEvent.click(screen.getByRole('button', { name: 'Tải thêm' }));
  await userEvent.click(
    await screen.findByRole('option', { name: 'LOC120 · Location 120' }),
  );
  await waitFor(() => expect(picker).toHaveTextContent('Location 120'));
  await userEvent.click(picker);
  await userEvent.type(
    screen.getByRole('combobox', { name: 'Tìm tòa nhà' }),
    'Location 110',
  );
  await waitFor(() =>
    expect(reads).toHaveBeenCalledWith({
      page: 1,
      pageSize: 50,
      search: 'Location 110',
    }),
  );
  expect(
    await screen.findByRole('option', { name: 'LOC110 · Location 110' }),
  ).toBeInTheDocument();
});

test('explicit location modes preserve unrelated fields and require both selections', async () => {
  const building = addFloor();
  let posts = 0;
  server.use(
    http.post(`*${apiRoutes.rooms.collection(fixtureIds.propertyA)}`, () => {
      posts++;

      return HttpResponse.json({}, { status: 400 });
    }),
  );
  await mount(propertyUrl);
  await userEvent.click(
    await screen.findByRole('button', { name: 'Tạo phòng' }),
  );
  const dialog = within(
    await screen.findByRole('dialog', { name: 'Tạo phòng' }),
  );
  expect(dialog.getByRole('radio', { name: /Phòng độc lập/ })).toBeChecked();
  expect(
    dialog.queryByRole('combobox', { name: 'Tòa nhà' }),
  ).not.toBeInTheDocument();
  await userEvent.type(dialog.getByLabelText('Mã phòng'), 'KEEP');
  await userEvent.type(
    dialog.getByLabelText('Giá thuê hiện tại (VND)'),
    '9223372036854775807',
  );
  await userEvent.click(
    dialog.getByRole('radio', { name: /Phòng thuộc tòa nhà/ }),
  );
  await userEvent.click(dialog.getByRole('button', { name: 'Tạo phòng' }));
  expect(
    await dialog.findByText('Chọn tòa nhà để tiếp tục.'),
  ).toBeInTheDocument();
  expect(posts).toBe(0);
  await userEvent.click(dialog.getByRole('combobox', { name: 'Tòa nhà' }));
  await userEvent.click(
    await screen.findByRole('option', {
      name: `${building.code} · ${building.name}`,
    }),
  );
  await userEvent.click(dialog.getByRole('combobox', { name: 'Tầng' }));
  await userEvent.click(
    await screen.findByRole('option', { name: 'F1 · Upper floor' }),
  );
  await userEvent.click(dialog.getByRole('radio', { name: /Phòng độc lập/ }));
  expect(dialog.getByLabelText('Mã phòng')).toHaveValue('KEEP');
  expect(dialog.getByLabelText('Giá thuê hiện tại (VND)')).toHaveValue(
    '9223372036854775807',
  );
  await userEvent.click(
    dialog.getByRole('radio', { name: /Phòng thuộc tòa nhà/ }),
  );
  expect(dialog.getByRole('combobox', { name: 'Tòa nhà' })).toHaveTextContent(
    'Chọn tòa nhà',
  );
  expect(dialog.getByRole('combobox', { name: 'Tầng' })).toBeDisabled();
});

test('a Building without Floors preserves the Room draft and offers no nested creation', async () => {
  const building = mockBuildings[0];
  await mount(`${propertyUrl}&roomBuildingId=${building.id}`);
  const open = await screen.findByRole('button', { name: 'Tạo phòng' });
  await waitFor(() => expect(open).toBeEnabled());
  await userEvent.click(open);
  const dialog = within(
    await screen.findByRole('dialog', { name: 'Tạo phòng' }),
  );
  await userEvent.type(dialog.getByLabelText('Mã phòng'), 'DRAFT');
  await dialog.findByText(/Tòa nhà chưa có tầng đang hoạt động/);
  expect(
    dialog.queryByRole('button', { name: 'Thêm tầng cho tòa nhà này' }),
  ).not.toBeInTheDocument();
  await userEvent.click(dialog.getByRole('button', { name: 'Tạo phòng' }));
  expect(dialog.getByLabelText('Mã phòng')).toHaveValue('DRAFT');
  expect(mockRooms).toHaveLength(0);
  expect(mockFloors).toHaveLength(0);
});

test('Structure hydrates a selected Building outside its filtered page and selects its first Floor', async () => {
  const building = addFloor();
  const router = await mount(
    `${propertyUrl}&tab=structure&structureBuildingId=${building.id}&q=nomatch&page=2&structureIndependentPage=3`,
  );
  await screen.findByRole('combobox', { name: 'Chọn tầng' });
  expect(
    screen.getAllByRole('button', {
      name: `${building.code} · ${building.name}`,
    }),
  ).toHaveLength(1);
  expect(
    screen.getByText('Tòa nhà đang chọn nằm ngoài danh sách hiện tại.'),
  ).toBeInTheDocument();
  expect(router.state.location.search).toContain('structureBuildingQ=nomatch');
  expect(router.state.location.search).toContain('structureBuildingPage=2');
  await waitFor(() =>
    expect(router.state.location.search).toContain(
      `structureFloorId=${floorId}`,
    ),
  );
  expect(router.state.location.search).toContain('structureIndependentPage=3');
});

test('Independent and Floor Rooms append independently without changing URL or replacing old tiles', async () => {
  const building = addFloor();
  for (let index = 1; index <= 42; index++)
    mockRooms.push({
      ...room,
      id: `50000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
      code: `${index <= 21 ? 'I' : 'F'}${String(index <= 21 ? index : index - 21).padStart(2, '0')}`,
      status: 'available',
      buildingId: index <= 21 ? null : building.id,
      floorId: index <= 21 ? null : floorId,
    });
  const router = await mount(
    `${propertyUrl}&tab=structure&structureBuildingId=${building.id}&structureFloorId=${floorId}`,
  );
  await screen.findByRole('link', { name: /Phòng I01/ });
  await screen.findByRole('link', { name: /Phòng F01/ });
  const before = router.state.location.search;
  expect(
    screen.queryByRole('link', { name: /Phòng I21/ }),
  ).not.toBeInTheDocument();
  await userEvent.click(
    screen.getByRole('button', { name: 'Xem thêm phòng độc lập' }),
  );
  await screen.findByRole('link', { name: /Phòng I21/ });
  expect(screen.getByRole('link', { name: /Phòng I01/ })).toBeInTheDocument();
  expect(
    screen.queryByRole('link', { name: /Phòng F21/ }),
  ).not.toBeInTheDocument();
  expect(router.state.location.search).toBe(before);
  const floor = within(screen.getByRole('region', { name: 'Phòng trên tầng' }));
  await userEvent.click(
    floor.getByRole('button', { name: 'Xem thêm phòng trên tầng' }),
  );
  await floor.findByRole('link', { name: /Phòng F21/ });
  expect(screen.getByRole('link', { name: /Phòng I21/ })).toBeInTheDocument();
  await userEvent.click(
    within(screen.getByRole('region', { name: 'Danh sách tòa nhà' })).getByRole(
      'link',
      { name: 'Xem phòng' },
    ),
  );
  expect(router.state.location.search).toContain(`roomFloorId=${floorId}`);
  expect(router.state.location.search).not.toContain('roomIndependentOnly');
});

test('eligible Floor lookup filters on the server before paging past inactive Floors', async () => {
  const building = mockBuildings[0];
  for (let index = 1; index <= 72; index++)
    mockFloors.push({
      id: `40000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
      propertyId: fixtureIds.propertyA,
      buildingId: building.id,
      code: index === 72 ? 'Z1' : `A${index}`,
      name: index === 72 ? 'Active Floor' : 'Inactive Floor',
      status: index === 72 ? 'active' : 'inactive',
      version: 1,
      displayOrder: null,
    });
  await mount(`${propertyUrl}&roomBuildingId=${building.id}`);
  const open = await screen.findByRole('button', { name: 'Tạo phòng' });
  await waitFor(() => expect(open).toBeEnabled());
  await userEvent.click(open);
  const dialog = within(
    await screen.findByRole('dialog', { name: 'Tạo phòng' }),
  );
  await userEvent.click(dialog.getByRole('combobox', { name: 'Tầng' }));
  expect(
    await screen.findByRole('option', { name: 'Z1 · Active Floor' }),
  ).toBeInTheDocument();
  expect(
    dialog.queryByText(/Tòa nhà chưa có tầng đang hoạt động/),
  ).not.toBeInTheDocument();
});

test('a late Floor Room response cannot appear under a newer selected Floor', async () => {
  const building = addFloor();
  const other = '40000000-0000-4000-8000-000000000002';
  mockFloors.push({
    ...mockFloors[0],
    id: other,
    code: 'F2',
    name: 'Other Floor',
  });
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  const requested = vi.fn();
  server.use(
    http.get(
      `*${apiRoutes.rooms.collection(fixtureIds.propertyA)}`,
      async ({ request }) => {
        const query = new URL(request.url).searchParams;
        if (query.get('independentOnly') === 'true')
          return HttpResponse.json({
            items: [],
            totalCount: 0,
            page: 1,
            pageSize: 20,
          });
        const old = query.get('floorId') === floorId;

        if (old) {
          requested();
          await pending;
        }

        return HttpResponse.json({
          items: [
            {
              ...room,
              buildingId: building.id,
              floorId: old ? floorId : other,
              buildingCode: building.code,
              buildingName: building.name,
              floorCode: old ? 'F1' : 'F2',
              floorName: old ? 'Upper floor' : 'Other Floor',
              code: old ? 'OLD' : 'CURRENT',
            },
          ],
          totalCount: 1,
          page: 1,
          pageSize: 20,
        });
      },
    ),
  );
  const router = await mount(
    `${propertyUrl}&tab=structure&structureBuildingId=${building.id}&structureFloorId=${floorId}`,
  );
  await waitFor(() => expect(requested).toHaveBeenCalled());
  await userEvent.click(
    await screen.findByRole('combobox', { name: 'Chọn tầng' }),
  );
  await userEvent.click(
    await screen.findByRole('option', { name: 'F2 · Other Floor' }),
  );
  await screen.findByRole('link', { name: /Phòng CURRENT/ });
  release();
  await waitFor(() =>
    expect(
      screen.queryByRole('link', { name: /Phòng OLD/ }),
    ).not.toBeInTheDocument(),
  );
  expect(router.state.location.search).toContain(`structureFloorId=${other}`);
});

test('Structure incremental errors retain tiles, retry the same page and deduplicate overlapping pages', async () => {
  let fail = true;
  const pages: number[] = [];
  const rows = Array.from({ length: 41 }, (_, index) => ({
    ...room,
    id: `60000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    code: `I${String(index + 1).padStart(2, '0')}`,
  }));
  server.use(
    http.get(
      `*${apiRoutes.rooms.collection(fixtureIds.propertyA)}`,
      ({ request }) => {
        const query = new URL(request.url).searchParams;
        const page = Number(query.get('page'));
        pages.push(page);
        expect(query.get('pageSize')).toBe('20');
        expect(query.get('independentOnly')).toBe('true');
        if (page === 2 && fail) return HttpResponse.json({}, { status: 503 });
        const items =
          page === 1
            ? rows.slice(0, 20)
            : page === 2
              ? rows.slice(19, 39)
              : rows.slice(39);

        return HttpResponse.json({ items, totalCount: 41, page, pageSize: 20 });
      },
    ),
  );
  await mount(`${propertyUrl}&tab=structure`);
  const section = within(
    await screen.findByRole('region', { name: 'Phòng độc lập' }),
  );
  await section.findByRole('link', { name: /Phòng I01/ });
  expect(section.getAllByRole('link', { name: /Phòng I\d/ })).toHaveLength(20);
  await userEvent.click(
    section.getByRole('button', { name: 'Xem thêm phòng độc lập' }),
  );
  const retry = await section.findByRole('button', {
    name: 'Thử tải thêm phòng độc lập',
  });
  expect(section.getByRole('link', { name: /Phòng I01/ })).toBeInTheDocument();
  fail = false;
  await userEvent.click(retry);
  await section.findByRole('link', { name: /Phòng I39/ });
  expect(section.getAllByRole('link', { name: /Phòng I20/ })).toHaveLength(1);
  await userEvent.click(
    section.getByRole('button', { name: 'Xem thêm phòng độc lập' }),
  );
  await section.findByRole('link', { name: /Phòng I41/ });
  expect(section.getAllByRole('link', { name: /Phòng I\d/ })).toHaveLength(41);
  expect(
    section.queryByRole('button', { name: 'Xem thêm phòng độc lập' }),
  ).not.toBeInTheDocument();
  expect(pages[0]).toBe(1);
  expect(pages[pages.length - 1]).toBe(3);
});

test('legacy Structure pages map to one bounded anchor and explicitly load earlier records', async () => {
  for (let index = 1; index <= 65; index++)
    mockRooms.push({
      ...room,
      id: `60000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
      code: `I${String(index).padStart(2, '0')}`,
      status: 'available',
    });
  const pages: number[] = [];
  server.events.on('request:start', ({ request }) => {
    const url = new URL(request.url);

    if (url.pathname === apiRoutes.rooms.collection(fixtureIds.propertyA)) {
      pages.push(Number(url.searchParams.get('page')));
      expect(url.searchParams.get('pageSize')).toBe('20');
    }
  });

  try {
    const router = await mount(
      `${propertyUrl}&tab=structure&structureIndependentPage=2&structureIndependentPageSize=50`,
    );
    const section = within(
      await screen.findByRole('region', { name: 'Phòng độc lập' }),
    );
    await section.findByRole('link', { name: /Phòng I51/ });
    expect(pages).toEqual([3]);
    expect(
      section.queryByRole('link', { name: /Phòng I01/ }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      section.getByRole('button', { name: 'Tải các mục trước' }),
    );
    await section.findByRole('link', { name: /Phòng I21/ });
    expect(
      section.getByRole('link', { name: /Phòng I51/ }),
    ).toBeInTheDocument();
    expect(pages).toEqual([3, 2]);
    expect(router.state.location.search).toContain(
      'structureIndependentPageSize=50',
    );
  } finally {
    server.events.removeAllListeners();
  }
});

test('Structure hides previously loaded tiles when a later page loses authorization', async () => {
  server.use(
    http.get(
      `*${apiRoutes.rooms.collection(fixtureIds.propertyA)}`,
      ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get('page'));

        return page === 1
          ? HttpResponse.json({
              items: [room],
              totalCount: 21,
              page,
              pageSize: 20,
            })
          : HttpResponse.json({ code: 'forbidden' }, { status: 403 });
      },
    ),
  );
  await mount(`${propertyUrl}&tab=structure`);
  const section = within(
    await screen.findByRole('region', { name: 'Phòng độc lập' }),
  );
  await section.findByRole('link', { name: /Phòng 101/ });
  await userEvent.click(
    section.getByRole('button', { name: 'Xem thêm phòng độc lập' }),
  );
  await waitFor(() =>
    expect(
      section.queryByRole('link', { name: /Phòng 101/ }),
    ).not.toBeInTheDocument(),
  );
  expect(
    section.queryByRole('button', { name: 'Thêm phòng độc lập' }),
  ).not.toBeInTheDocument();
});

test.each(['owner', 'cashier'])(
  'an actually empty Building hides Floor controls and Room grids for %s',
  async (role) => {
    const building = mockBuildings[0];
    await mount(
      `${propertyUrl}&tab=structure&structureBuildingId=${building.id}`,
      role,
    );
    await screen.findByText('Chưa có tầng.');
    expect(
      screen.queryByRole('combobox', { name: 'Chọn tầng' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('Bộ lọc tầng')).not.toBeInTheDocument();
    expect(
      screen.queryByText('Chọn tầng để xem phòng.'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('region', { name: 'Phòng trên tầng' }),
    ).not.toBeInTheDocument();
    if (role === 'owner')
      expect(screen.getByRole('button', { name: 'Thêm tầng' })).toBeEnabled();
    else
      expect(
        screen.queryByRole('button', { name: 'Thêm tầng' }),
      ).not.toBeInTheDocument();
  },
);

test('a filtered Floor miss keeps reset available and is distinct from no Floors', async () => {
  const building = addFloor();
  const router = await mount(
    `${propertyUrl}&tab=structure&structureBuildingId=${building.id}&structureFloorStatus=inactive`,
  );
  await screen.findByText('Không tìm thấy tầng.');
  expect(screen.queryByText('Chưa có tầng.')).not.toBeInTheDocument();
  await userEvent.click(
    screen.getByRole('button', { name: 'Xóa bộ lọc tầng' }),
  );
  const selector = await screen.findByRole('combobox', { name: 'Chọn tầng' });
  await userEvent.click(selector);
  await screen.findByRole('option', { name: 'F1 · Upper floor' });
  expect(router.state.location.search).not.toContain('structureFloorStatus');
});

test('pending and failed Floor reads never report an empty Building and recover in place', async () => {
  const building = addFloor();
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  const requested = vi.fn();
  server.use(
    http.get(
      `*${apiRoutes.floors.collection(fixtureIds.propertyA, building.id)}`,
      async () => {
        requested();
        await pending;

        return HttpResponse.json({}, { status: 503 });
      },
    ),
  );
  await mount(
    `${propertyUrl}&tab=structure&structureBuildingId=${building.id}`,
  );
  await waitFor(() => expect(requested).toHaveBeenCalled());
  expect(screen.queryByText('Chưa có tầng.')).not.toBeInTheDocument();
  expect(
    screen.queryByRole('combobox', { name: 'Chọn tầng' }),
  ).not.toBeInTheDocument();
  release();
  const retry = await screen.findByRole('button', { name: 'Thử lại' });
  expect(screen.queryByText('Chưa có tầng.')).not.toBeInTheDocument();
  server.resetHandlers();
  await userEvent.click(retry);
  await screen.findByRole('combobox', { name: 'Chọn tầng' });
});
