import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { within, fireEvent, act } from '@testing-library/react';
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
  mockBuildings,
  mockFloors,
  mockPropertyAccess,
  fixtureActor,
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
const Capture = () => {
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
test('background Floor refresh never overwrites draft or accepted revision', async () => {
  seed();
  await mount(floorPath());
  const dialog = within(await edit('tầng'));
  await userEvent.clear(dialog.getByLabelText('Tên tầng'));
  await userEvent.type(dialog.getByLabelText('Tên tầng'), 'Draft');
  mockFloors[0].name = 'Other editor';
  mockFloors[0].version++;
  await act(async () => {
    await capturedClient.invalidateQueries({
      predicate: (query) => query.queryKey[3] === 'floor',
    });
  });
  expect(dialog.getByLabelText('Tên tầng')).toHaveValue('Draft');
  await waitFor(() =>
    expect(dialog.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled(),
  );
  expect(useNotifications.getState().notifications).toHaveLength(0);
});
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
  await dialog.findByText('Đã lưu thay đổi. Chưa tải lại được dữ liệu.');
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
  await dialog.findByText('Choose a supported order.');
  expect(dialog.getByLabelText('Thứ tự hiển thị')).toHaveFocus();
  expect(useNotifications.getState().notifications).toHaveLength(1);
  expect(useNotifications.getState().queue).toHaveLength(0);
});
