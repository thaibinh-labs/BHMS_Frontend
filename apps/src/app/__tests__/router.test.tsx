import { QueryClient } from '@tanstack/react-query';
import { matchRoutes, type RouteObject } from 'react-router';

import { appPageCatalog, getAppPages } from '../page-catalog';
import {
  getAppRoutes,
  getBreadcrumbs,
  getNavigationItems,
} from '../route-catalog';
import { createAppRoutes } from '../router';

// Guards and layouts are pathless, so collect the routes that carry a path.
const pathRoutes = (routes: RouteObject[] = []): RouteObject[] =>
  routes.flatMap((route) =>
    route.path !== undefined ? [route] : pathRoutes(route.children),
  );

test('registers all P1 module entries from the route catalogue', () => {
  const routes = createAppRoutes(new QueryClient());

  expect(routes.map((route) => route.path)).toEqual([
    '/',
    '/login',
    '/app',
    '*',
  ]);
  expect(pathRoutes(routes[2]?.children).map((route) => route.path)).toEqual(
    getAppRoutes()
      .flatMap((route) =>
        route.id === 'audit'
          ? ['audit', 'audit/:eventId']
          : route.id === 'contract-deposit'
            ? ['contracts', 'contracts/new', 'contracts/:contractId']
            : route.id === 'tenant-occupancy'
              ? [
                  'tenants',
                  'tenants/new',
                  'tenants/link',
                  'tenants/:tenantId',
                  'tenants/:tenantId/edit',
                ]
              : route.id === 'access'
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
                        'properties/:propertyId/rooms',
                        'properties/:propertyId/rooms/new',
                        'properties/:propertyId/rooms/:roomId',
                        'properties/:propertyId/buildings/new',
                        'properties/:propertyId/buildings/:buildingId',
                        'properties/:propertyId/buildings/:buildingId/floors/new',
                        'properties/:propertyId/buildings/:buildingId/floors/:floorId',
                      ]
                    : [route.path],
      )
      .concat('*'),
  );
});

test('derives sidebar, mobile navigation, and breadcrumbs from one catalogue', () => {
  expect(getNavigationItems('sidebar').map((route) => route.id)).toEqual(
    getAppRoutes().map((route) => route.id),
  );
  expect(getNavigationItems('mobile').map((route) => route.id)).toEqual(
    getAppRoutes().map((route) => route.id),
  );
  expect(getBreadcrumbs(getAppRoutes()[1])).toEqual([
    { label: 'BHMS', href: '/app' },
    { label: 'Khu trọ và phòng', href: '/app/properties' },
  ]);
});

test('keeps Audit terminals under one lazy layout with their catalog metadata', async () => {
  const routes = createAppRoutes(new QueryClient());
  const list = matchRoutes(routes, '/app/audit')!;
  const detail = matchRoutes(
    routes,
    '/app/audit/50000000-0000-4000-8000-000000000001',
  )!;
  const layout = list.at(-2)!.route;
  expect(detail.at(-2)!.route).toBe(layout);
  expect(layout.path).toBeUndefined();
  expect(layout.children?.map(({ handle }) => handle.page)).toEqual(
    appPageCatalog
      .filter(({ routeId }) => routeId === 'audit')
      .map(({ page }) => page),
  );
  if (typeof layout.lazy !== 'function')
    throw new Error('Missing module layout.');
  const loaded = await layout.lazy();
  expect(loaded.Component).toBe(
    (await import('../routes/app/audit-layout')).default,
  );
});

test('covers each navigation entry with one base page and keeps deferred entries unavailable', () => {
  for (const route of getAppRoutes()) {
    const basePages = getAppPages().filter(
      (page) => page.routeId === route.id && page.path === route.path,
    );
    expect(basePages).toHaveLength(1);
    expect(basePages[0].page.title).toBe(route.label);
  }

  expect(new Set(getAppPages().map((page) => page.path)).size).toBe(
    getAppPages().length,
  );
  expect(
    getAppRoutes()
      .filter((route) => route.availability === 'available')
      .map((route) => route.id),
  ).toEqual([
    'property-room',
    'tenant-occupancy',
    'contract-deposit',
    'users',
    'access',
    'audit',
  ]);
  expect(
    getAppRoutes().filter((route) => route.authorization === 'placeholder'),
  ).toHaveLength(3);
});

test.each([
  ['/app/audit', 'list'],
  ['/app/audit/50000000-0000-4000-8000-000000000001', 'detail'],
  ['/app/users', 'list'],
  ['/app/users/new', 'wizard'],
  ['/app/users/example?tab=access', 'detail'],
  ['/app/access', 'list'],
  ['/app/access/users/example', 'form'],
  ['/app/access/members/example', 'form'],
  ['/app/access/roles/new', 'form'],
  ['/app/access/roles/example', 'form'],
  ['/app/audit', 'list'],
  ['/app', 'state'],
  ['/app/properties', 'list'],
  ['/app/tenants', 'list'],
  ['/app/tenants/new', 'form'],
  ['/app/tenants/link', 'list'],
  ['/app/tenants/example', 'detail'],
  ['/app/contracts', 'list'],
  ['/app/meters', 'state'],
  ['/app/invoices', 'state'],
])(
  'declares the target page contract for %s without changing routing',
  (url, pattern) => {
    const matches = matchRoutes(createAppRoutes(new QueryClient()), url);
    const handle = matches?.at(-1)?.route.handle;

    if (!handle || !('routeId' in handle) || !('titleKey' in handle.page)) {
      throw new Error(`Missing app page metadata for ${url}`);
    }

    expect(handle.page).toMatchObject({ shell: 'app', pattern });
    expect(handle.page.titleKey.trim()).not.toBe('');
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
  const getRoute = routeCatalog.getAppRouteDefinition;
  const lookup = vi
    .spyOn(routeCatalog, 'getAppRouteDefinition')
    .mockImplementation((id) => {
      const route = getRoute(id);

      return id === 'users'
        ? { ...route, path: 'accounts', labelKey: 'common:account' as const }
        : route;
    });

  try {
    const { getAppPages: renamedPages } = await import('../page-catalog');
    const userPages = renamedPages().filter((page) => page.routeId === 'users');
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

test.each(getAppRoutes().map(({ id }) => id))(
  'lazy-loads the registered module for %s',
  async (routeId) => {
    const route = pathRoutes(
      createAppRoutes(new QueryClient())[2].children,
    ).find((child) => child.handle?.routeId === routeId);
    if (typeof route?.lazy !== 'function')
      throw new Error(`Missing lazy route: ${routeId}`);
    const loaded = await route.lazy();
    const expected =
      routeId === 'property-room'
        ? await import('../routes/app/properties')
        : routeId === 'tenant-occupancy'
          ? await import('../routes/app/tenants')
          : routeId === 'contract-deposit'
            ? await import('../routes/app/contracts')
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
