import { QueryClient } from '@tanstack/react-query';

import { createAppRoutes } from '../router';

test('registers only the Gate 1 BHMS route surface', () => {
  const routes = createAppRoutes(new QueryClient());

  expect(routes.map((route) => route.path)).toEqual([
    '/',
    '/login',
    '/app',
    '*',
  ]);
  expect(routes[2]?.children?.map((route) => route.path)).toEqual(['']);
});
