import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { act, fireEvent, within } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { RouterProvider, createMemoryRouter } from 'react-router';

import PropertiesRoute from '@/app/routes/app/properties';
import AppRoot from '@/app/routes/app/root';
import { useNotifications } from '@/components/ui/notifications';
import { usePropertyCommand } from '@/features/properties/shared/hooks/use-property-command';
import { apiRoutes } from '@/lib/api-routes';
import {
  usePropertyContext,
  type PropertyContextValue,
} from '@/lib/property-context';
import { queryResource } from '@/lib/query-keys';
import { createHttpSessionPort } from '@/lib/session/http-session-port';
import { tokenStore } from '@/lib/session/token-store';
import {
  fixtureActor,
  fixtureIds,
  mockBuildings,
  mockFloors,
  mockProperties,
  mockPropertyAccess,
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
let capturedClient: QueryClient;
let capturedAuthority: PropertyContextValue;
let capturedCommand: ReturnType<typeof usePropertyCommand>;

const Capture = () => {
  capturedAuthority = usePropertyContext();
  capturedCommand = usePropertyCommand({ authority: 'property-manage' });
  capturedClient = useQueryClient();

  return <PropertiesRoute />;
};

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
        children: [{ path: 'properties/*', element: <Capture /> }],
      },
    ],
    { initialEntries: [path] },
  );
  unmountCurrent = render(<RouterProvider router={router} />).unmount;

  return router;
};

const p = fixtureIds.propertyA;
const buildingPath = () =>
  `/app/properties/${p}/buildings/${mockBuildings[0].id}?propertyId=${p}`;
const floorPath = () =>
  `${buildingPath().split('?')[0]}/floors/${mockFloors[0].id}?propertyId=${p}`;
const seed = () =>
  mockFloors.push({
    id: crypto.randomUUID(),
    propertyId: p,
    buildingId: mockBuildings[0].id,
    code: 'F1',
    name: 'First floor',
    displayOrder: 0,
    status: 'active',
    version: 1,
  });

const edit = async (kind: 'tòa nhà' | 'tầng') => {
  await userEvent.click(
    await screen.findByRole('button', { name: `Chỉnh sửa ${kind}` }),
  );

  return await screen.findByRole('dialog');
};

test.each(['buildings', 'floors'] as const)(
  '%s filters hide failed cached reads and detail links retain list context',
  async (kind) => {
    seed();
    const isBuildingList = kind === 'buildings';
    const path = isBuildingList
      ? `/app/properties/${p}?propertyId=${p}&tab=structure`
      : buildingPath();
    const collection = isBuildingList
      ? apiRoutes.buildings.collection(p)
      : apiRoutes.floors.collection(p, mockBuildings[0].id);
    const noun = isBuildingList ? 'tòa nhà' : 'tầng';
    const item = isBuildingList ? mockBuildings[0] : mockFloors[0];
    const actionName = isBuildingList
      ? `Chi tiết tòa nhà ${item.code}`
      : `Xem chi tiết ${noun} ${item.code} · ${item.name}`;
    const queryKey = isBuildingList ? 'structureBuildingQ' : 'q';
    const router = await mount(path);
    const section = within(
      await screen.findByRole('region', {
        name: isBuildingList ? 'Danh sách tòa nhà' : 'Tầng',
      }),
    );
    await section.findByRole('link', { name: actionName });
    server.use(
      http.get(`*${collection}`, () =>
        HttpResponse.json({ title: 'Unavailable' }, { status: 503 }),
      ),
    );
    await act(async () => {
      await capturedClient.invalidateQueries({
        predicate: (query) => queryResource(query)?.resource === kind,
      });
    });
    const retryName = isBuildingList ? 'Thử tải lại' : 'Thử lại';
    await section.findByRole('button', { name: retryName });
    if (isBuildingList)
      expect(
        section.getByRole('link', { name: actionName }),
      ).toBeInTheDocument();
    else
      expect(
        section.queryByRole('link', { name: actionName }),
      ).not.toBeInTheDocument();
    server.resetHandlers();
    await userEvent.click(section.getByRole('button', { name: retryName }));
    await section.findByRole('link', { name: actionName });
    await userEvent.click(screen.getByRole('combobox', { name: 'Trạng thái' }));
    await userEvent.click(
      await screen.findByRole('option', {
        name: 'Ngưng hoạt động',
      }),
    );
    await section.findByText(new RegExp(`Không tìm thấy ${noun}`));
    expect(
      section.queryByRole('link', { name: actionName }),
    ).not.toBeInTheDocument();
    await userEvent.click(section.getByRole('button', { name: 'Xóa bộ lọc' }));
    await section.findByRole('link', { name: actionName });
    await userEvent.type(section.getByLabelText(`Tìm ${noun}`), item.code);
    await waitFor(() =>
      expect(
        new URLSearchParams(router.state.location.search).get(queryKey),
      ).toBe(item.code),
    );
    await waitFor(() => {
      const href = section
        .getByRole('link', { name: actionName })
        .getAttribute('href')!;
      const returnTo = new URL(href, 'https://bhms.local').searchParams.get(
        'returnTo',
      );
      expect(returnTo).toContain(`${queryKey}=${item.code}`);
    });
    await waitFor(() => {
      expect(
        capturedClient.isFetching({
          predicate: (query) => queryResource(query)?.resource === kind,
        }),
      ).toBe(0);
    });
    const detailLink = section.getByRole('link', {
      name: actionName,
    });

    if (kind === 'buildings') {
      expect(
        section.getByRole('button', { name: `${item.code} · ${item.name}` }),
      ).toHaveAttribute('aria-expanded', 'false');
    } else {
      expect(detailLink).toHaveAttribute(
        'href',
        section
          .getByRole('link', { name: `${item.code} · ${item.name}` })
          .getAttribute('href'),
      );
    }

    await userEvent.click(detailLink);
    await screen.findByRole('heading', {
      name: `${item.code} · ${item.name}`,
      level: 1,
    });
    const returnTo = new URLSearchParams(router.state.location.search).get(
      'returnTo',
    );
    expect(returnTo).toContain(`${queryKey}=${item.code}`);
  },
);

test('pending Building write blocks duplicate submit and dismissal until authoritative completion', async () => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const writes = vi.fn();
  server.use(
    http.put(
      `*${apiRoutes.buildings.detail(':propertyId', ':buildingId')}`,
      async () => {
        writes();
        await gate;
        mockBuildings[0].name = 'Committed';
        mockBuildings[0].version++;

        return HttpResponse.json(mockBuildings[0]);
      },
    ),
  );
  await mount(buildingPath());
  const dialog = within(await edit('tòa nhà'));
  await userEvent.clear(dialog.getByLabelText('Tên tòa nhà'));
  await userEvent.type(dialog.getByLabelText('Tên tòa nhà'), 'Committed');
  await userEvent.click(dialog.getByRole('button', { name: 'Lưu thay đổi' }));
  await waitFor(() => expect(writes).toHaveBeenCalledTimes(1));
  expect(dialog.getByRole('button', { name: 'Close dialog' })).toBeDisabled();
  expect(dialog.getByLabelText('Tên tòa nhà')).toBeDisabled();
  fireEvent.submit(dialog.getByRole('form', { name: 'Chỉnh sửa tòa nhà' }));
  await userEvent.keyboard('{Escape}');
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(writes).toHaveBeenCalledTimes(1);
  await act(async () => release());
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
});
test('permission loss during Floor editing preserves the draft with one API notification and no write', async () => {
  seed();
  const writes = vi.fn();
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'PUT') writes();
  });
  await mount(floorPath());
  const dialog = within(await edit('tầng'));
  await userEvent.clear(dialog.getByLabelText('Tên tầng'));
  await userEvent.type(dialog.getByLabelText('Tên tầng'), 'Preserved');
  const access = mockPropertyAccess(fixtureActor('Owner').id, p)!;
  server.use(
    http.get(`*${apiRoutes.properties.access(':propertyId')}`, () =>
      HttpResponse.json({
        ...access,
        effectiveCapabilities: ['property.read'],
      }),
    ),
  );
  await userEvent.click(dialog.getByRole('button', { name: 'Lưu thay đổi' }));
  await waitFor(() =>
    expect(dialog.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled(),
  );
  expect(dialog.getByLabelText('Tên tầng')).toHaveValue('Preserved');
  expect(writes).not.toHaveBeenCalled();
  await waitFor(() =>
    expect(useNotifications.getState().notifications).toHaveLength(1),
  );
  server.events.removeAllListeners();
});
test.each(['building', 'floor'] as const)(
  'background %s refresh never overwrites draft or accepted revision',
  async (kind) => {
    seed();
    const noun = kind === 'building' ? 'tòa nhà' : 'tầng';
    const item = kind === 'building' ? mockBuildings[0] : mockFloors[0];
    await mount(kind === 'building' ? buildingPath() : floorPath());
    const dialog = within(await edit(noun));
    await userEvent.clear(dialog.getByLabelText(`Tên ${noun}`));
    await userEvent.type(dialog.getByLabelText(`Tên ${noun}`), 'Draft');
    item.name = 'Other editor';
    item.version++;
    await act(async () => {
      await capturedClient.invalidateQueries({
        predicate: (query) => queryResource(query)?.resource === kind,
      });
    });
    expect(dialog.getByLabelText(`Tên ${noun}`)).toHaveValue('Draft');
    await waitFor(() =>
      expect(
        dialog.getByRole('button', { name: 'Lưu thay đổi' }),
      ).toBeDisabled(),
    );
    expect(useNotifications.getState().notifications).toHaveLength(0);
  },
);

test('committed Floor save with failed refetch shows one warning and never repeats the write', async () => {
  seed();
  let saved = false;
  const writes = vi.fn();
  server.use(
    http.put(
      `*${apiRoutes.floors.detail(':propertyId', ':buildingId', ':floorId')}`,
      async ({ request }) => {
        writes();
        Object.assign(mockFloors[0], await request.json(), { version: 2 });
        saved = true;

        return HttpResponse.json(mockFloors[0]);
      },
    ),
    http.get(
      `*${apiRoutes.floors.detail(':propertyId', ':buildingId', ':floorId')}`,
      () =>
        saved
          ? HttpResponse.json({ title: 'Unavailable' }, { status: 503 })
          : HttpResponse.json(mockFloors[0]),
    ),
  );
  await mount(floorPath());
  const dialog = within(await edit('tầng'));
  await userEvent.clear(dialog.getByLabelText('Tên tầng'));
  await userEvent.type(dialog.getByLabelText('Tên tầng'), 'Committed');
  await userEvent.click(dialog.getByRole('button', { name: 'Lưu thay đổi' }));
  await screen.findByText(
    'Không thể xác thực lại dữ liệu và quyền truy cập. Hãy tải lại trước khi tiếp tục.',
  );
  expect(dialog.getByLabelText('Tên tầng')).toHaveValue('Committed');
  expect(dialog.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
  expect(writes).toHaveBeenCalledTimes(1);
  expect(useNotifications.getState().notifications).toMatchObject([
    { type: 'warning' },
  ]);
  expect(useNotifications.getState().queue).toHaveLength(0);
});
test('server Floor order validation maps its wire field once and focuses the field', async () => {
  seed();
  server.use(
    http.put(
      `*${apiRoutes.floors.detail(':propertyId', ':buildingId', ':floorId')}`,
      () =>
        HttpResponse.json(
          {
            status: 400,
            code: 'validation_failed',
            title: 'Invalid',
            errors: { DisplayOrder: ['Choose a supported order.'] },
          },
          { status: 400 },
        ),
    ),
  );
  await mount(floorPath());
  const dialog = within(await edit('tầng'));
  await userEvent.clear(dialog.getByLabelText('Thứ tự hiển thị'));
  await userEvent.type(dialog.getByLabelText('Thứ tự hiển thị'), '8');
  await userEvent.click(dialog.getByRole('button', { name: 'Lưu thay đổi' }));
  await dialog.findByText(
    'Thứ tự hiển thị phải là số nguyên từ 0 đến 2147483647.',
  );
  expect(
    dialog.queryByText('Choose a supported order.'),
  ).not.toBeInTheDocument();
  expect(dialog.getByLabelText('Thứ tự hiển thị')).toHaveFocus();
  expect(useNotifications.getState().notifications).toHaveLength(1);
  expect(useNotifications.getState().notifications[0].message).toBe(
    'Thứ tự hiển thị phải là số nguyên từ 0 đến 2147483647.',
  );
  expect(useNotifications.getState().queue).toHaveLength(0);
});

const createCases = [
  {
    noun: 'khu trọ',
    path: '/app/properties',
    collection: () => apiRoutes.properties.collection,
  },
  {
    noun: 'tòa nhà',
    path: `/app/properties/${p}?propertyId=${p}&tab=structure`,
    collection: () => apiRoutes.buildings.collection(p),
  },
  {
    noun: 'tầng',
    path: buildingPath(),
    collection: () => apiRoutes.floors.collection(p, mockBuildings[0].id),
  },
];

test.each(createCases)(
  '$noun creation opens a modal and retains the filtered list after success',
  async ({ noun, path, collection }) => {
    const initial = `${path}${path.includes('?') ? '&' : '?'}q=MODAL&status=active&page=2`;
    const writes = vi.fn();
    server.events.on('request:start', ({ request }) => {
      if (
        request.method === 'POST' &&
        new URL(request.url).pathname === collection()
      )
        writes();
    });
    const router = await mount(initial);
    if (noun === 'tòa nhà')
      await waitFor(() =>
        expect(router.state.location.search).toContain(
          'structureBuildingQ=MODAL',
        ),
      );
    const opener = await screen.findByRole('button', {
      name: noun === 'tòa nhà' ? 'Thêm tòa nhà' : `Tạo ${noun}`,
    });
    const before = router.state.location;
    await userEvent.click(opener);
    const dialog = within(
      await screen.findByRole('dialog', { name: `Tạo ${noun}` }),
    );
    expect(router.state.location).toBe(before);
    await userEvent.click(dialog.getByRole('button', { name: `Tạo ${noun}` }));
    expect(dialog.getByLabelText(`Mã ${noun}`)).toHaveFocus();
    expect(writes).not.toHaveBeenCalled();
    await userEvent.type(dialog.getByLabelText(`Mã ${noun}`), 'MODAL');
    await userEvent.type(dialog.getByLabelText(`Tên ${noun}`), 'Modal created');
    await userEvent.click(dialog.getByRole('button', { name: `Tạo ${noun}` }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(router.state.location).toBe(before);
    expect(writes).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(opener).toHaveFocus());
    await userEvent.click(opener);
    expect(await screen.findByLabelText(`Mã ${noun}`)).toHaveValue('');
    await userEvent.type(screen.getByLabelText(`Mã ${noun}`), 'Discard');
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Hủy' }),
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    server.events.removeAllListeners();
  },
);

test.each(createCases)(
  '$noun committed creation stays blocked without recovery controls or repeated writes',
  async ({ noun, path, collection }) => {
    let saved = false;
    let failRefresh = true;
    const writes = vi.fn();
    server.events.on('request:start', ({ request }) => {
      if (
        request.method === 'POST' &&
        new URL(request.url).pathname === collection()
      ) {
        saved = true;
        writes();
      }
    });
    server.use(
      http.get(`*${collection()}`, () => {
        if (saved && failRefresh)
          return HttpResponse.json({ title: 'Unavailable' }, { status: 503 });
      }),
    );
    const router = await mount(path);
    await userEvent.click(
      await screen.findByRole('button', {
        name: noun === 'tòa nhà' ? 'Thêm tòa nhà' : `Tạo ${noun}`,
      }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await userEvent.type(dialog.getByLabelText(`Mã ${noun}`), 'RECOVER');
    await userEvent.type(
      dialog.getByLabelText(`Tên ${noun}`),
      'Committed creation',
    );
    await userEvent.click(dialog.getByRole('button', { name: `Tạo ${noun}` }));
    await screen.findByText(
      'Không thể xác thực lại dữ liệu và quyền truy cập. Hãy tải lại trước khi tiếp tục.',
    );
    expect(dialog.getByRole('button', { name: `Tạo ${noun}` })).toBeDisabled();
    fireEvent.submit(dialog.getByRole('form'));
    expect(writes).toHaveBeenCalledTimes(1);
    failRefresh = false;
    await userEvent.click(dialog.getByRole('button', { name: 'Hủy' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(writes).toHaveBeenCalledTimes(1);
    expect(
      `${router.state.location.pathname}${router.state.location.search}`,
    ).toBe(path);
    server.events.removeAllListeners();
  },
);

test.each(createCases)(
  '$noun create command is absent for read-only actors',
  async ({ noun, path }) => {
    await mount(path, 'cashier');
    await screen.findByRole('heading', { level: 1 });
    expect(
      screen.queryByRole('button', {
        name: noun === 'tòa nhà' ? 'Thêm tòa nhà' : `Tạo ${noun}`,
      }),
    ).not.toBeInTheDocument();
  },
);

test('Floor invalid integer/range inputs produce Vietnamese errors without writes', async () => {
  const writes = vi.fn();
  server.events.on('request:start', ({ request }) => {
    if (
      request.method === 'POST' &&
      new URL(request.url).pathname ===
        apiRoutes.floors.collection(p, mockBuildings[0].id)
    )
      writes();
  });
  await mount(buildingPath());
  await userEvent.click(
    await screen.findByRole('button', { name: 'Tạo tầng' }),
  );
  const dialog = within(await screen.findByRole('dialog'));
  await userEvent.type(dialog.getByLabelText('Mã tầng'), 'INVALID');
  await userEvent.type(dialog.getByLabelText('Tên tầng'), 'Invalid order');

  for (const value of ['abc', '1.5', '-1', '2147483648']) {
    fireEvent.change(dialog.getByLabelText('Thứ tự hiển thị'), {
      target: { value },
    });
    await userEvent.click(dialog.getByRole('button', { name: 'Tạo tầng' }));
    expect(dialog.getByLabelText('Thứ tự hiển thị')).toHaveFocus();
    expect(dialog.getByText(/Thứ tự hiển thị phải/)).toBeInTheDocument();
    expect(writes).not.toHaveBeenCalled();
  }

  server.events.removeAllListeners();
});

test.each(createCases)(
  '$noun saving blocks modal dismissal and duplicate creation',
  async ({ noun, path, collection }) => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const writes = vi.fn();
    server.use(
      http.post(`*${collection()}`, async ({ request }) => {
        writes();
        const values = (await request.json()) as Record<string, unknown>;
        await gate;

        return HttpResponse.json({
          id: crypto.randomUUID(),
          propertyId: p,
          buildingId: mockBuildings[0].id,
          address: null,
          description: null,
          displayOrder: null,
          ...values,
          status: 'active',
          version: 1,
        });
      }),
    );
    await mount(path);
    await userEvent.click(
      await screen.findByRole('button', {
        name: noun === 'tòa nhà' ? 'Thêm tòa nhà' : `Tạo ${noun}`,
      }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await userEvent.type(dialog.getByLabelText(`Mã ${noun}`), 'PENDING');
    await userEvent.type(
      dialog.getByLabelText(`Tên ${noun}`),
      'Pending creation',
    );
    await userEvent.click(dialog.getByRole('button', { name: `Tạo ${noun}` }));
    await waitFor(() => expect(writes).toHaveBeenCalledTimes(1));
    expect(dialog.getByRole('button', { name: 'Close dialog' })).toBeDisabled();
    expect(dialog.getByRole('button', { name: 'Hủy' })).toBeDisabled();
    await userEvent.keyboard('{Escape}');
    fireEvent.submit(dialog.getByRole('form'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(writes).toHaveBeenCalledTimes(1);
    await act(async () => release());
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  },
);

test('Floor creation remains committed without recovery controls when the parent detail refresh fails', async () => {
  let saved = false;
  let failRefresh = true;
  const writes = vi.fn();
  server.events.on('request:start', ({ request }) => {
    if (
      request.method === 'POST' &&
      new URL(request.url).pathname ===
        apiRoutes.floors.collection(p, mockBuildings[0].id)
    ) {
      saved = true;
      writes();
    }
  });
  server.use(
    http.get(`*${apiRoutes.buildings.detail(p, mockBuildings[0].id)}`, () => {
      if (saved && failRefresh)
        return HttpResponse.json({ title: 'Unavailable' }, { status: 503 });
    }),
  );
  await mount(buildingPath());
  await userEvent.click(
    await screen.findByRole('button', { name: 'Tạo tầng' }),
  );
  const dialog = within(await screen.findByRole('dialog'));
  await userEvent.type(dialog.getByLabelText('Mã tầng'), 'PARENT-FAIL');
  await userEvent.type(dialog.getByLabelText('Tên tầng'), 'Committed floor');
  await userEvent.click(dialog.getByRole('button', { name: 'Tạo tầng' }));
  await screen.findByText(
    'Không thể xác thực lại dữ liệu và quyền truy cập. Hãy tải lại trước khi tiếp tục.',
  );
  expect(dialog.getByLabelText('Mã tầng')).toHaveValue('PARENT-FAIL');
  expect(writes).toHaveBeenCalledTimes(1);
  failRefresh = false;
  await userEvent.click(dialog.getByRole('button', { name: 'Hủy' }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(writes).toHaveBeenCalledTimes(1);
  expect(mockFloors).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ code: 'PARENT-FAIL', name: 'Committed floor' }),
    ]),
  );
  server.events.removeAllListeners();
});

test('stable scoped authorization reads the actor once and invalid/no-op submits read neither authority nor write', async () => {
  await mount(buildingPath());
  const dialog = within(await edit('tòa nhà'));
  const reads = vi.fn();

  const observe = ({ request }: { request: Request }) => {
    if (new URL(request.url).pathname === apiRoutes.session.currentUser)
      reads();
  };

  server.events.on('request:start', observe);

  try {
    fireEvent.submit(dialog.getByRole('form', { name: 'Chỉnh sửa tòa nhà' }));
    expect(reads).not.toHaveBeenCalled();
    await userEvent.clear(dialog.getByLabelText('Tên tòa nhà'));
    fireEvent.submit(dialog.getByRole('form', { name: 'Chỉnh sửa tòa nhà' }));
    expect(reads).not.toHaveBeenCalled();
    await act(async () => {
      await capturedCommand.authorize();
    });
    expect(reads).toHaveBeenCalledTimes(1);
  } finally {
    server.events.removeListener('request:start', observe);
  }
});

test('pending authority rejects a Property switch without adopting the old scope error', async () => {
  const router = await mount(buildingPath());
  await waitFor(() => expect(capturedAuthority.status).toBe('ready'));
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const entered = vi.fn();
  server.use(
    http.get(`*${apiRoutes.properties.access(p)}`, async () => {
      entered();
      await gate;

      return HttpResponse.json(mockPropertyAccess(fixtureActor('Owner').id, p));
    }),
  );
  let pending!: Promise<unknown>;
  act(() => {
    pending = capturedAuthority.revalidateAuthority().then(
      () => ({ rejected: false }),
      () => ({ rejected: true }),
    );
  });
  await waitFor(() => expect(entered).toHaveBeenCalled());
  await act(async () => {
    await router.navigate(`/app/properties/${fixtureIds.propertyB}`);
  });
  await act(async () => {
    release();
    expect(await pending).toEqual({ rejected: true });
  });
  expect(capturedAuthority.selection).toEqual({
    kind: 'property',
    propertyId: fixtureIds.propertyB,
  });
  expect(capturedAuthority.error).toBeNull();
});

test('mismatched fresh access revision rejects authority and cannot enable a command', async () => {
  await mount(buildingPath());
  await waitFor(() => expect(capturedAuthority.status).toBe('ready'));
  server.use(
    http.get(`*${apiRoutes.properties.access(p)}`, () =>
      HttpResponse.json({
        ...mockPropertyAccess(fixtureActor('Owner').id, p),
        accessVersion: crypto.randomUUID(),
      }),
    ),
  );
  await act(async () => {
    await expect(capturedAuthority.revalidateAuthority()).rejects.toThrow(
      'authority changed',
    );
  });
  expect(capturedAuthority.can('property.manage')).toBe(false);
});

test.each([
  'property-detail',
  'building-create',
  'building-detail',
  'floor-create',
  'floor-detail',
] as const)(
  '%s deep link canonicalizes scope and renders the path target',
  async (target) => {
    seed();
    const building = mockBuildings[0];
    const floor = mockFloors[0];
    const surfaces = {
      'property-detail': {
        path: `/app/properties/${p}`,
        title: `${mockProperties[0].code} · ${mockProperties[0].name}`,
      },
      'building-create': {
        path: `/app/properties/${p}/buildings/new`,
        title: 'Tạo tòa nhà',
      },
      'building-detail': {
        path: buildingPath().split('?')[0],
        title: `${building.code} · ${building.name}`,
      },
      'floor-create': {
        path: `${buildingPath().split('?')[0]}/floors/new`,
        title: 'Tạo tầng',
      },
      'floor-detail': {
        path: floorPath().split('?')[0],
        title: `${floor.code} · ${floor.name}`,
      },
    };
    const { path, title } = surfaces[target];
    const router = await mount(path);
    await screen.findByRole('heading', { level: 1, name: title });
    expect(router.state.location.pathname).toBe(path);
    expect(router.state.location.search).toBe(`?propertyId=${p}`);
    expect(capturedAuthority.selection).toEqual({
      kind: 'property',
      propertyId: p,
    });
  },
);
