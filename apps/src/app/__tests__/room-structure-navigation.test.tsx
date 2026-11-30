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
