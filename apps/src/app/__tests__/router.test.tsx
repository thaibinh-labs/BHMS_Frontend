import { QueryClient } from '@tanstack/react-query';
import { matchRoutes } from 'react-router';

import { appPageCatalog } from '../page-catalog';
import {
  appRouteCatalog,
  getBreadcrumbs,
  getNavigationItems,
} from '../route-catalog';
import { createAppRoutes } from '../router';

test('registers all P1 module entries from the route catalogue', () => {
  const routes = createAppRoutes(new QueryClient());

  expect(routes.map((route) => route.path)).toEqual([
    '/',
    '/login',
    '/app',
    '*',
  ]);
  expect(routes[2]?.children?.map((route) => route.path)).toEqual(
    appRouteCatalog.flatMap((route) =>
      route.id === 'access'
        ? [
            'access',
            'access/users/:userId',
            'access/members/:userId',
            'access/roles/:roleId',
          ]
        : route.id === 'users'
          ? ['users', 'users/new', 'users/:userId']
          : route.id === 'property-room'
            ? [
                'properties',
                'properties/new',
                'properties/:propertyId',
                'properties/:propertyId/buildings/new',
                'properties/:propertyId/buildings/:buildingId',
                'properties/:propertyId/buildings/:buildingId/floors/new',
                'properties/:propertyId/buildings/:buildingId/floors/:floorId',
              ]
            : [route.path],
    ),
  );
});

test('derives sidebar, mobile navigation, and breadcrumbs from one catalogue', () => {
  expect(getNavigationItems('sidebar').map((route) => route.id)).toEqual(
    appRouteCatalog.map((route) => route.id),
  );
  expect(getNavigationItems('mobile').map((route) => route.id)).toEqual(
    appRouteCatalog.map((route) => route.id),
  );
  expect(getBreadcrumbs(appRouteCatalog[1])).toEqual([
    { label: 'BHMS', href: '/app' },
    { label: 'Khu trọ và phòng', href: '/app/properties' },
  ]);
});

test('covers each navigation entry with one base page and keeps deferred entries unavailable', () => {
  for (const route of appRouteCatalog) {
    const basePages = appPageCatalog.filter(
      (page) => page.routeId === route.id && page.path === route.path,
    );
    expect(basePages).toHaveLength(1);
    expect(basePages[0].page.title).toBe(route.label);
  }
  expect(new Set(appPageCatalog.map((page) => page.path)).size).toBe(
    appPageCatalog.length,
  );
  expect(
    appRouteCatalog
      .filter((route) => route.availability === 'available')
      .map((route) => route.id),
  ).toEqual(['property-room', 'users', 'access']);
  expect(
    appRouteCatalog.filter((route) => route.authorization === 'placeholder'),
  ).toHaveLength(5);
});

test.each([
  ['/app/users', 'list'],
  ['/app/users/new', 'wizard'],
  ['/app/users/example?tab=access', 'detail'],
  ['/app/access', 'list'],
  ['/app/access/users/example', 'form'],
  ['/app/access/members/example', 'form'],
  ['/app/access/roles/new', 'form'],
  ['/app/access/roles/example', 'form'],
  ['/app/audit', 'state'],
  ['/app', 'state'],
  ['/app/properties', 'list'],
  ['/app/tenants', 'state'],
  ['/app/contracts', 'state'],
  ['/app/meters', 'state'],
  ['/app/invoices', 'state'],
])(
  'declares the target page contract for %s without changing routing',
  (url, pattern) => {
    const matches = matchRoutes(createAppRoutes(new QueryClient()), url);
    const handle = matches?.at(-1)?.route.handle;
    if (!handle || !('routeId' in handle) || !('title' in handle.page)) {
      throw new Error(`Missing app page metadata for ${url}`);
    }
    expect(handle.page).toMatchObject({ shell: 'app', pattern });
    expect(handle.page.title.trim()).not.toBe('');
    expect(handle.routeId).toBeDefined();
    if (url === '/app/access/roles/new') {
      expect(matches?.at(-1)?.params.roleId).toBe('new');
    }
  },
);

test('declares dedicated auth/recovery shells and the redirect exemption', () => {
  const routes = createAppRoutes(new QueryClient());
  expect(matchRoutes(routes, '/')?.at(-1)?.route.handle?.page).toEqual({
    shell: 'none',
    exemption: 'redirect',
  });
  expect(
    matchRoutes(routes, '/login')?.at(-1)?.route.handle?.page,
  ).toMatchObject({
    shell: 'auth',
    pattern: 'form',
  });
  expect(
    matchRoutes(routes, '/missing')?.at(-1)?.route.handle?.page,
  ).toMatchObject({
    shell: 'recovery',
    pattern: 'state',
  });
});

test('derives base titles and child URL prefixes from a renamed module', async () => {
  vi.resetModules();
  const routeCatalog = await import('../route-catalog');
  const getRoute = routeCatalog.getAppRoute;
  const lookup = vi
    .spyOn(routeCatalog, 'getAppRoute')
    .mockImplementation((id) => {
      const route = getRoute(id);
      return id === 'users'
        ? { ...route, path: 'accounts', label: 'Tài khoản' }
        : route;
    });

  try {
    const { appPageCatalog: renamedPages } = await import('../page-catalog');
    const userPages = renamedPages.filter((page) => page.routeId === 'users');
    expect(userPages.map(({ path }) => path)).toEqual([
      'accounts',
      'accounts/new',
      'accounts/:userId',
    ]);
    expect(userPages.map(({ page }) => page.title)).toEqual([
      'Tài khoản',
      'Tạo người dùng',
      'Chi tiết người dùng',
    ]);
  } finally {
    lookup.mockRestore();
    vi.resetModules();
  }
});

test.each(appRouteCatalog.map(({ id }) => id))(
  'lazy-loads the registered module for %s',
  async (routeId) => {
    const route = createAppRoutes(new QueryClient())[2].children?.find(
      (child) => child.handle?.routeId === routeId,
    );
    if (typeof route?.lazy !== 'function')
      throw new Error(`Missing lazy route: ${routeId}`);
    const loaded = await route.lazy();
    const expected =
      routeId === 'property-room'
        ? await import('../routes/app/properties')
        : routeId === 'users'
          ? await import('../routes/app/users')
          : routeId === 'access'
            ? await import('../routes/app/access')
            : routeId === 'audit'
              ? await import('../routes/app/audit')
              : await import('../routes/app/module-entry');
    expect(loaded.Component).toBe(expected.default);
  },
);
