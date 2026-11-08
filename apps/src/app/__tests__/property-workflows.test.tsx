import { within, fireEvent } from '@testing-library/react';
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
  resetAccessFixtures,
} from '@/testing/mocks/access-fixtures';
import { resetMockSession } from '@/testing/mocks/handlers';
import { server } from '@/testing/mocks/server';
import {
  choosePageAction,
  render,
  screen,
  userEvent,
  waitFor,
} from '@/testing/test-utils';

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

afterEach(async () => {
  unmountCurrent?.();
  unmountCurrent = undefined;
  tokenStore.clear();
  // Radix releases its focus scope asynchronously; complete the old dialog's
  // restoration before the next test mounts a new page and starts typing.
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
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

const detail = (id = fixtureIds.propertyA) =>
  `/app/properties/${id}?propertyId=${id}`;

const lifecycleAction = async (name = 'Ngưng hoạt động khu trọ') => {
  await screen.findByRole('button', { name: 'Thêm thao tác trang' });
  const button = screen.queryByRole('button', { name });

  if (button) {
    await userEvent.click(button);

    return;
  }

  await choosePageAction(name);
};

const openEdit = async () => {
  await lifecycleAction('Chỉnh sửa khu trọ');

  return await screen.findByRole('dialog', { name: 'Chỉnh sửa khu trọ' });
};

test('invalid creation focuses the first field without a write; valid creation navigates to committed Property', async () => {
  const writes = vi.fn();
  server.events.on('request:start', ({ request }) => {
    if (
      request.method === 'POST' &&
      new URL(request.url).pathname === apiRoutes.properties.collection
    )
      writes();
  });
  const router = await mount('/app/properties/new');
  await userEvent.click(
    await screen.findByRole('button', { name: 'Tạo khu trọ' }),
  );
  expect(writes).not.toHaveBeenCalled();
  expect(useNotifications.getState().notifications).toHaveLength(0);
  expect(screen.getByLabelText('Mã khu trọ')).toHaveFocus();
  await userEvent.type(screen.getByLabelText('Mã khu trọ'), 'NEW');
  await userEvent.type(screen.getByLabelText('Tên khu trọ'), 'New Property');
  await userEvent.click(screen.getByRole('button', { name: 'Tạo khu trọ' }));
  await waitFor(() =>
    expect(router.state.location.pathname).toMatch(
      /properties\/[0-9a-f-]{36}$/,
    ),
  );
  expect(mockProperties.find((item) => item.code === 'NEW')).toMatchObject({
    name: 'New Property',
    address: null,
    status: 'active',
  });
  expect(writes).toHaveBeenCalledTimes(1);
  server.events.removeAllListeners();
});

test('read-only actors see facts and Building rows without administration commands', async () => {
  await mount(detail(), 'cashier');
  await userEvent.click(
    await screen.findByRole('tab', { name: 'Theo cấu trúc' }),
  );
  await screen.findByRole('heading', { name: 'Danh sách tòa nhà' });
  await screen.findByText(mockBuildings[0].name, { exact: false });
  expect(
    screen.queryByRole('button', { name: 'Chỉnh sửa khu trọ' }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: 'Ngưng hoạt động khu trọ' }),
  ).not.toBeInTheDocument();
});

test('edit preserves immutable code and sends no semantic no-op write', async () => {
  const writes = vi.fn();
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'PUT') writes();
  });
  await mount(detail());
  const dialog = within(await openEdit());
  const name = dialog.getByLabelText('Tên khu trọ');
  expect(dialog.getByLabelText('Mã khu trọ')).toHaveAttribute('readonly');
  await userEvent.type(name, ' ');
  fireEvent.submit(dialog.getByRole('form', { name: 'Chỉnh sửa khu trọ' }));
  expect(writes).not.toHaveBeenCalled();
  expect(useNotifications.getState().notifications).toHaveLength(0);
  await userEvent.clear(name);
  await userEvent.type(name, ' Updated Property ');
  await userEvent.click(dialog.getByRole('button', { name: 'Lưu thay đổi' }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(mockProperties[0]).toMatchObject({
    name: 'Updated Property',
    version: 2,
  });
  expect(writes).toHaveBeenCalledTimes(1);
  server.events.removeAllListeners();
});

test('stale update keeps draft visible and disables resubmission', async () => {
  server.use(
    http.put(`*${apiRoutes.properties.detail(':propertyId')}`, () =>
      HttpResponse.json(
        { status: 409, code: 'concurrency_conflict', title: 'Stale' },
        { status: 409 },
      ),
    ),
  );
  await mount(detail());
  const dialog = within(await openEdit());
  const name = dialog.getByLabelText('Tên khu trọ');
  await userEvent.clear(name);
  await userEvent.type(name, 'Keep my draft');
  await userEvent.click(dialog.getByRole('button', { name: 'Lưu thay đổi' }));
  await waitFor(() =>
    expect(dialog.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled(),
  );
  expect(
    dialog.queryByRole('region', { name: 'Khôi phục khu trọ' }),
  ).not.toBeInTheDocument();
  expect(name).toHaveValue('Keep my draft');
  expect(dialog.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
  expect(
    dialog.queryByRole('button', { name: 'Tải lại khu trọ' }),
  ).not.toBeInTheDocument();
});

test('lifecycle requires reason and confirmation; active descendants preserve the attempted reason', async () => {
  await mount(detail());
  await lifecycleAction();
  const dialog = within(await screen.findByRole('dialog'));
  await userEvent.click(dialog.getByRole('button', { name: 'Xác nhận' }));
  expect(dialog.getByLabelText('Lý do')).toHaveFocus();
  expect(mockProperties[0].version).toBe(1);
  await userEvent.type(dialog.getByLabelText('Lý do'), 'Scheduled closure');
  await userEvent.click(dialog.getByRole('checkbox'));
  await userEvent.click(dialog.getByRole('button', { name: 'Xác nhận' }));
  await screen.findByText('Trạng thái không cho phép thao tác');
  expect(dialog.getByLabelText('Lý do')).toHaveValue('Scheduled closure');
  expect(mockProperties[0].status).toBe('active');
});

test('successful lifecycle merges partial response without discarding Property facts', async () => {
  const before = { ...mockProperties[1] };
  await mount(detail(fixtureIds.propertyB));
  await lifecycleAction();
  const dialog = within(await screen.findByRole('dialog'));
  await userEvent.type(dialog.getByLabelText('Lý do'), 'Scheduled closure');
  await userEvent.click(dialog.getByRole('checkbox'));
  await userEvent.click(dialog.getByRole('button', { name: 'Xác nhận' }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(mockProperties[1]).toMatchObject({
    name: before.name,
    address: before.address,
    status: 'inactive',
    version: 2,
  });
  await lifecycleAction('Kích hoạt lại khu trọ');
  expect(
    await screen.findByRole('dialog', { name: 'Kích hoạt lại khu trọ' }),
  ).toBeInTheDocument();
});

test('malformed create response blocks duplicate submission without recovery actions', async () => {
  const writes = vi.fn();
  server.use(
    http.post(`*${apiRoutes.properties.collection}`, () => {
      writes();

      return HttpResponse.json({ id: 'invalid' }, { status: 201 });
    }),
  );
  await mount('/app/properties/new');
  await userEvent.type(await screen.findByLabelText('Mã khu trọ'), 'UNCERTAIN');
  await userEvent.type(
    screen.getByLabelText('Tên khu trọ'),
    'Uncertain result',
  );
  // Observe feedback emission instead of racing the notification's visible TTL.
  const feedback = vi.fn(useNotifications.getState().addNotification);
  useNotifications.setState({ addNotification: feedback });
  expect(screen.getByLabelText('Mã khu trọ')).toHaveValue('UNCERTAIN');
  expect(screen.getByLabelText('Tên khu trọ')).toHaveValue('Uncertain result');
  expect(screen.getByRole('button', { name: 'Tạo khu trọ' })).toBeEnabled();
  await userEvent.click(screen.getByRole('button', { name: 'Tạo khu trọ' }));
  await waitFor(() => expect(writes).toHaveBeenCalledOnce(), { timeout: 3000 });
  await waitFor(
    () =>
      expect(feedback).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Không thể hoàn tất yêu cầu',
          type: 'error',
        }),
      ),
    { timeout: 3000 },
  );
  expect(screen.getByRole('button', { name: 'Tạo khu trọ' })).toBeDisabled();
  expect(writes).toHaveBeenCalledTimes(1);
});

test('committed edit with failed refresh stays recoverable without a second write', async () => {
  let committed = false;
  const writes = vi.fn();
  server.use(
    http.put(
      `*${apiRoutes.properties.detail(':propertyId')}`,
      async ({ request }) => {
        writes();
        const input = await request.json();
        Object.assign(mockProperties[0], input, { version: 2 });
        committed = true;

        return HttpResponse.json(mockProperties[0]);
      },
    ),
    http.get(`*${apiRoutes.buildings.collection(':propertyId')}`, () =>
      HttpResponse.json(
        { title: 'Unavailable' },
        { status: committed ? 503 : 200 },
      ),
    ),
  );
  // Keep the initial Building list valid, then fail only refresh after save.
  server.use(
    http.get(`*${apiRoutes.buildings.collection(':propertyId')}`, () =>
      committed
        ? HttpResponse.json({ title: 'Unavailable' }, { status: 503 })
        : HttpResponse.json({
            items: [],
            page: 1,
            pageSize: 20,
            totalCount: 0,
          }),
    ),
  );
  await mount(`${detail()}&tab=structure`);
  const dialog = within(await openEdit());
  await userEvent.clear(dialog.getByLabelText('Tên khu trọ'));
  await userEvent.type(dialog.getByLabelText('Tên khu trọ'), 'Committed name');
  await userEvent.click(dialog.getByRole('button', { name: 'Lưu thay đổi' }));
  await screen.findByText(
    'Không thể xác thực lại dữ liệu và quyền truy cập. Hãy tải lại trước khi tiếp tục.',
  );
  expect(dialog.getByLabelText('Tên khu trọ')).toHaveValue('Committed name');
  expect(dialog.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
  expect(writes).toHaveBeenCalledTimes(1);
});

test('closing and reopening a conflicted editor loads the latest revision', async () => {
  await mount(detail());
  const dialog = within(await openEdit());
  await userEvent.clear(dialog.getByLabelText('Tên khu trọ'));
  await userEvent.type(dialog.getByLabelText('Tên khu trọ'), 'Discarded draft');
  mockProperties[0].version++;
  mockProperties[0].name = 'Other editor';
  await userEvent.click(dialog.getByRole('button', { name: 'Lưu thay đổi' }));
  await waitFor(() =>
    expect(dialog.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled(),
  );
  expect(
    dialog.queryByRole('region', { name: 'Khôi phục khu trọ' }),
  ).not.toBeInTheDocument();
  expect(
    dialog.queryByRole('button', { name: 'Tải lại khu trọ' }),
  ).not.toBeInTheDocument();
  await userEvent.click(dialog.getByRole('button', { name: 'Hủy' }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  const reopened = within(await openEdit());
  await waitFor(() =>
    expect(reopened.getByLabelText('Tên khu trọ')).toHaveValue('Other editor'),
  );
  expect(reopened.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
});

test('a failed authority check while opening the editor shows an error instead of doing nothing', async () => {
  await mount(detail());
  await screen.findByRole('button', { name: 'Thêm thao tác trang' });
  server.use(
    http.get('*/api/v1/properties/:propertyId/access', () =>
      HttpResponse.json({ code: 'unexpected_error' }, { status: 500 }),
    ),
  );

  await lifecycleAction('Chỉnh sửa khu trọ');

  await waitFor(() =>
    expect(
      useNotifications
        .getState()
        .notifications.some((item) => item.type === 'error'),
    ).toBe(true),
  );
  expect(
    screen.queryByRole('dialog', { name: 'Chỉnh sửa khu trọ' }),
  ).not.toBeInTheDocument();
});
