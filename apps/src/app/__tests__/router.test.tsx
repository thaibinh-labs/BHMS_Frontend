import { QueryClient } from '@tanstack/react-query';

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
