import { QueryClient } from '@tanstack/react-query';
import {
  createMemoryRouter,
  RouterProvider,
  type RouteObject,
} from 'react-router';

import { createHttpSessionPort } from '@/lib/session/http-session-port';
import { tokenStore } from '@/lib/session/token-store';
import { resetMockSession } from '@/testing/mocks/handlers';
import { render, screen } from '@/testing/test-utils';

import { createAppRoutes } from '../router';

// A guard-less stand-in proves the router itself enforces the catalog guard.
vi.mock('@/app/routes/app/users', () => ({
  clientLoader: undefined,
  clientAction: undefined,
  default: () => <p>Users page content</p>,
}));

vi.mock('@/app/routes/auth/login', () => ({
  clientLoader: undefined,
  clientAction: undefined,
  default: () => {
    throw new Error('secret login stack detail');
  },
}));

// jsdom can't run lazy route Requests, so resolve each lazy module before mounting.
const eager = async (route: RouteObject): Promise<RouteObject> => {
  const { lazy, children, ...rest } = route;
  const resolved =
    typeof lazy === 'function' ? await lazy() : ({} as Partial<RouteObject>);

  return {
    ...rest,
    ...resolved,
    ...(children ? { children: await Promise.all(children.map(eager)) } : {}),
  } as RouteObject;
};

const mount = async (
  path: string,
  pick: (route: RouteObject) => RouteObject,
) => {
  const routes = createAppRoutes(new QueryClient()).map(pick);
  const router = createMemoryRouter(await Promise.all(routes.map(eager)), {
    initialEntries: [path],
  });

  return render(<RouterProvider router={router} />);
};

// Keep only the shell and its catch-all child, so no other lazy page loads.
const shellWithCatchAll = (route: RouteObject): RouteObject =>
  route.path === '/app'
    ? ({
        ...route,
        children: route.children?.filter((child) => child.path === '*'),
      } as RouteObject)
    : route;

beforeEach(() => {
  resetMockSession();
  tokenStore.clear();
});

afterEach(() => tokenStore.clear());

test('a failing login module shows the route fallback without the error detail', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  await mount('/login', (route) => route);

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'BHMS-RENDER-ERROR',
  );
  expect(screen.queryByText(/secret login stack/)).not.toBeInTheDocument();
});

test('an unknown /app path renders not-found inside the shell', async () => {
  await createHttpSessionPort().signIn({
    email: 'owner@local',
    password: 'demo',
  });
  await mount('/app/unknown', shellWithCatchAll);

  expect(
    await screen.findByText('404 · Đường dẫn này không tồn tại trong BHMS.'),
  ).toBeInTheDocument();
  expect(screen.getAllByRole('main')).toHaveLength(1);
  expect(screen.getByRole('link', { name: 'Về trang chủ' })).toHaveAttribute(
    'href',
    '/app',
  );
  expect(
    screen.getAllByRole('navigation', { name: /điều hướng/i }).length,
  ).toBeGreaterThan(0);
});

// Keep the shell and the Users route chain; the guard must stop before the page loads.
const shellWithUsers = (route: RouteObject): RouteObject =>
  route.path === '/app'
    ? ({
        ...route,
        children: route.children?.filter((child) =>
          JSON.stringify(child, (_key, value) =>
            typeof value === 'function' ? undefined : value,
          ).includes('"routeId":"users"'),
        ),
      } as RouteObject)
    : route;

test('the catalog guard shows the forbidden state without the capability', async () => {
  await createHttpSessionPort().signIn({
    email: 'cashier@local',
    password: 'demo',
  });
  await mount('/app/users?scope=all', shellWithUsers);

  expect(
    await screen.findByText('Không có quyền truy cập'),
  ).toBeInTheDocument();
});
