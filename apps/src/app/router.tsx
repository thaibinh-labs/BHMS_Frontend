import { QueryClient, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router';
import { RouterProvider } from 'react-router/dom';

import { appPageCatalog, dedicatedPageContracts } from '@/app/page-catalog';
import { RouteErrorFallback } from '@/components/errors/main';
import { paths } from '@/config/paths';
import { ProtectedRoute } from '@/lib/auth';

const convert = (queryClient: QueryClient) => (module: any) => {
  const { clientLoader, clientAction, default: Component, ...rest } = module;
  return {
    ...rest,
    loader: clientLoader?.(queryClient),
    action: clientAction?.(queryClient),
    Component,
  };
};

export const createAppRoutes = (queryClient: QueryClient): RouteObject[] => [
  {
    path: paths.home.path,
    handle: { page: dedicatedPageContracts.home },
    lazy: () => import('./routes/landing').then(convert(queryClient)),
  },
  {
    path: paths.auth.login.path,
    handle: { page: dedicatedPageContracts.login },
    lazy: () => import('./routes/auth/login').then(convert(queryClient)),
  },
  {
    path: paths.app.root.path,
    lazy: () =>
      import('./routes/app/root').then(({ default: AppRoot }) => ({
        Component: () => (
          <ProtectedRoute>
            <AppRoot />
          </ProtectedRoute>
        ),
      })),
    ErrorBoundary: RouteErrorFallback,
    children: appPageCatalog.map(({ path, routeId, page }) => ({
      path,
      handle: { routeId, page },
      lazy: () =>
        routeId === 'property-room'
          ? import('./routes/app/properties').then(convert(queryClient))
          : routeId === 'access'
            ? import('./routes/app/access').then(convert(queryClient))
            : routeId === 'users'
              ? import('./routes/app/users').then(convert(queryClient))
              : routeId === 'audit'
                ? import('./routes/app/audit').then(convert(queryClient))
                : import('./routes/app/module-entry').then(
                    convert(queryClient),
                  ),
    })),
  },
  {
    path: '*',
    handle: { page: dedicatedPageContracts.notFound },
    lazy: () => import('./routes/not-found').then(convert(queryClient)),
  },
];

export const createAppRouter = (queryClient: QueryClient) =>
  createBrowserRouter(createAppRoutes(queryClient));

export const AppRouter = () => {
  const queryClient = useQueryClient();
  const router = useMemo(() => createAppRouter(queryClient), [queryClient]);

  return <RouterProvider router={router} />;
};
