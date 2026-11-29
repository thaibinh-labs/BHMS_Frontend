import { within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import {
  addFloor,
  floorId,
  mount,
  propertyUrl,
  room,
} from '@/app/__tests__/room-harness';
import { apiRoutes } from '@/lib/api-routes';
import {
  fixtureIds,
  mockRooms,
  mockBuildings,
  mockFloors,
} from '@/testing/mocks/access-fixtures';
import { server } from '@/testing/mocks/server';
import { screen, userEvent, waitFor } from '@/testing/test-utils';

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
