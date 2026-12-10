import { QueryClient } from '@tanstack/react-query';
import { matchRoutes, type RouteObject } from 'react-router';

import { appHref } from '@/config/paths';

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
        route.id === 'dashboard'
          ? [route.path, 'reports/:report']
          : route.id === 'audit'
            ? ['audit', 'audit/:eventId']
            : route.id === 'contract-deposit'
              ? ['contracts', 'contracts/new', 'contracts/:contractId']
              : route.id === 'meter-service'
                ? [
                    'billing',
                    'billing/periods/:periodId',
                    'billing/services',
                    'billing/services/:serviceId',
                    'billing/meters',
                    'billing/meters/:meterId',
                  ]
                : route.id === 'tenant-occupancy'
                  ? [
                      'tenants',
                      'tenants/new',
                      'tenants/link',
                      'tenants/:tenantId',
                      'tenants/:tenantId/edit',
                    ]
                  : route.id === 'invoice-payment-debt'
                    ? [
                        'invoices',
                        'invoices/:invoiceId',
                        'invoices/:invoiceId/edit',
                        'invoices/payments',
                        'invoices/payments/:paymentId',
                        'invoices/debt',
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
    (await import('../routes/app/audit/layout')).default,
  );
});

test('covers each navigation entry with one base page and has no placeholder left', () => {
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
    'dashboard',
    'property-room',
    'tenant-occupancy',
    'contract-deposit',
    'meter-service',
    'invoice-payment-debt',
    'users',
    'audit',
  ]);
  expect(
    getAppRoutes().filter((route) => route.authorization === 'placeholder'),
  ).toHaveLength(0);
});

test.each([
  ['/app/audit', 'list'],
  ['/app/audit/50000000-0000-4000-8000-000000000001', 'detail'],
  ['/app/users', 'list'],
  ['/app/users/new', 'wizard'],
  ['/app/users/example?tab=access', 'detail'],
  ['/app/audit', 'list'],
  ['/app', 'dashboard'],
  ['/app/properties', 'list'],
  ['/app/tenants', 'list'],
  ['/app/tenants/new', 'form'],
  ['/app/tenants/link', 'list'],
  ['/app/tenants/example', 'detail'],
  ['/app/contracts', 'list'],
  ['/app/billing/services', 'list'],
  ['/app/billing/services/example', 'detail'],
  ['/app/invoices', 'list'],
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

test('keeps every page of a module under the module path', () => {
  for (const route of getAppRoutes())
    for (const page of appPageCatalog.filter(
      ({ routeId }) => routeId === route.id,
    ))
      expect(
        // The dashboard is the root module, so its other pages sit beside it.
        !route.path ||
          page.path === route.path ||
          page.path.startsWith(`${route.path}/`),
      ).toBe(true);
});

test.each([
  ['dashboard', {}, {}, '/app'],
  ['tenants', {}, { propertyId: 'p1' }, '/app/tenants?propertyId=p1'],
  [
    'contract',
    { contractId: 'c1' },
    { propertyId: 'p1', tab: undefined },
    '/app/contracts/c1?propertyId=p1',
  ],
  ['user', { userId: 'u1' }, {}, '/app/users/u1'],
] as const)(
  'builds %s links from the page paths',
  (id, params, search, href) => {
    expect(appHref(id, params as never, search)).toBe(href);
  },
);

test.each(appPageCatalog.map((page) => [page.path, page] as const))(
  'lazy-loads the registered page for %s',
  async (path, page) => {
    const route = pathRoutes(
      createAppRoutes(new QueryClient())[2].children,
    ).find((child) => child.path === path);
    if (typeof route?.lazy !== 'function')
      throw new Error(`Missing lazy route: ${path}`);
    const loaded = await route.lazy();
    expect(loaded.Component).toBe((await page.load()).default);
  },
);
