import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';

import PropertiesRoute from '@/app/routes/app/properties';
import AppRoot from '@/app/routes/app/root';
import { apiRoutes } from '@/lib/api-routes';
import { fixtureActors } from '@/lib/session/fixture-actors';
import { createHttpSessionPort } from '@/lib/session/http-session-port';
import { tokenStore } from '@/lib/session/token-store';
import {
  fixtureIds,
  mockProperties,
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

test('empty directory and global creation do not wait for Property discovery', async () => {
  mockProperties.splice(0);
  const router = await mount('/app/properties/new?propertyId=revoked');
  expect(await screen.findByText('Quản trị toàn hệ thống')).toBeInTheDocument();
  await waitFor(() => expect(router.state.location.search).toBe(''));
  expect(
    screen.queryByRole('combobox', { name: /Phạm vi/ }),
  ).not.toBeInTheDocument();
});

test('directory clears selected scope without loading a revoked remembered Property or granting global staff scope', async () => {
  sessionStorage.setItem(
    `bhms.property.${fixtureActors.Manager.id}`,
    fixtureIds.propertyB,
  );
  const detail = vi.fn();
  server.use(
    http.get(`*${apiRoutes.properties.detail(':propertyId')}`, () => {
      detail();

      return HttpResponse.json({}, { status: 404 });
    }),
  );
  const router = await mount(
    `/app/properties?propertyId=${fixtureIds.propertyB}&q=A&page=2`,
    'manager',
  );
  await screen.findByText('Khu trọ được truy cập');
  await waitFor(() => expect(router.state.location.search).toBe('?q=A&page=2'));
  expect(detail).not.toHaveBeenCalled();
  expect(
    sessionStorage.getItem(`bhms.property.${fixtureActors.Manager.id}`),
  ).toBe(fixtureIds.propertyB);
});

test('nested deep links select path Property and switching context drops child identifiers', async () => {
  const router = await mount(
    `/app/properties/${fixtureIds.propertyA}/buildings/new`,
  );
  await waitFor(() =>
    expect(router.state.location.search).toBe(
      `?propertyId=${fixtureIds.propertyA}`,
    ),
  );
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('combobox', { name: /Khu trọ An Bình/ }),
  );
  await user.click(await screen.findByRole('option', { name: /B ·/ }));
  await waitFor(() =>
    expect(router.state.location.pathname).toBe(
      `/app/properties/${fixtureIds.propertyB}`,
    ),
  );
});

test('explicit scope mismatch sends no selected Property requests', async () => {
  const detail = vi.fn();
  server.use(
    http.get(`*${apiRoutes.properties.detail(':propertyId')}`, () => {
      detail();

      return HttpResponse.json({}, { status: 404 });
    }),
  );
  await mount(
    `/app/properties/${fixtureIds.propertyA}?propertyId=${fixtureIds.propertyB}`,
  );
  await screen.findByText('Phạm vi hoặc quyền thực hiện không hợp lệ.');
  expect(detail).not.toHaveBeenCalled();
});

test('Header loads all accessible Properties without search or pagination controls', async () => {
  for (let index = 3; index <= 125; index++)
    mockProperties.push({
      ...mockProperties[0],
      id: `10000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
      code: `Z${String(index).padStart(3, '0')}`,
      name: `Khu ${index}`,
    });
  await mount(`/app/properties/${fixtureIds.propertyA}`);
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('combobox', { name: /Khu trọ An Bình/ }),
  );
  expect(
    screen.queryByRole('searchbox', { name: 'Tìm khu trọ' }),
  ).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Sau' })).not.toBeInTheDocument();
  await user.click(
    await screen.findByRole('option', { name: 'Z125 · Khu 125' }),
  );
  expect(
    await screen.findByRole('combobox', { name: /Z125 · Khu 125/ }),
  ).toBeInTheDocument();
});

test('Header list failure retains selection and supports explicit retry outside the options', async () => {
  let failed = true;
  server.use(
    http.get(`*${apiRoutes.properties.collection}`, ({ request }) => {
      if (new URL(request.url).searchParams.get('pageSize') !== '100') return;

      return failed
        ? HttpResponse.json({ title: 'Unavailable' }, { status: 503 })
        : HttpResponse.json({
            items: mockProperties,
            totalCount: mockProperties.length,
            page: 1,
            pageSize: 100,
          });
    }),
  );
  await mount(`/app/properties/${fixtureIds.propertyA}`);
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('combobox', { name: /Khu trọ An Bình/ }),
  );
  await screen.findByText(
    'Không tải được danh sách khu trọ. Đóng danh sách để thử lại.',
  );
  await user.keyboard('{Escape}');
  expect(
    screen.getByRole('combobox', { name: /Khu trọ An Bình/ }),
  ).toBeInTheDocument();
  failed = false;
  await user.click(screen.getByRole('button', { name: 'Tải lại danh sách' }));
  await waitFor(() =>
    expect(
      screen.queryByRole('button', { name: 'Tải lại danh sách' }),
    ).not.toBeInTheDocument(),
  );
  await user.click(screen.getByRole('combobox', { name: /Khu trọ An Bình/ }));
  expect(
    await screen.findByRole('option', { name: /B ·/ }),
  ).toBeInTheDocument();
});

test('Header empty global scope keeps the authorized All option without property choices', async () => {
  mockProperties.splice(0);
  await mount('/app?scope=all');
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('combobox', { name: /Tất cả khu trọ/ }),
  );
  expect(
    await screen.findByRole('option', { name: 'Tất cả khu trọ' }),
  ).toBeInTheDocument();
  await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(1));
  expect(
    await screen.findByText('Chưa có khu trọ.', {
      selector: '[role="status"]',
    }),
  ).toBeInTheDocument();
});
