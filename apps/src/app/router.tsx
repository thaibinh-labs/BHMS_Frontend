import { QueryClient, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';

import { appRouteCatalog } from '@/app/route-catalog';
import { paths } from '@/config/paths';
import { ProtectedRoute } from '@/lib/auth';

import {
  default as AppRoot,
  ErrorBoundary as AppRootErrorBoundary,
} from './routes/app/root';

const convert = (queryClient: QueryClient) => (module: any) => {
  const { clientLoader, clientAction, default: Component, ...rest } = module;
  return {
    ...rest,
    loader: clientLoader?.(queryClient),
    action: clientAction?.(queryClient),
    Component,
  };
};

export const createAppRoutes = (queryClient: QueryClient) => [
  {
    path: paths.home.path,
    lazy: () => import('./routes/landing').then(convert(queryClient)),
  },
  {
    path: paths.auth.login.path,
    lazy: () => import('./routes/auth/login').then(convert(queryClient)),
  },
  {
    path: paths.app.root.path,
    element: (
      <ProtectedRoute>
        <AppRoot />
      </ProtectedRoute>
    ),
    ErrorBoundary: AppRootErrorBoundary,
    children: appRouteCatalog.flatMap((route) =>
      (route.id === 'access'
        ? [
            'access',
            'access/users/:userId',
            'access/members/:userId',
            'access/roles/:roleId',
          ]
        : route.id === 'users'
          ? ['users', 'users/new', 'users/:userId']
          : [route.path]
      ).map((path) => ({
        path,
        handle: { routeId: route.id },
        lazy: () =>
          route.id === 'access'
            ? import('./routes/app/access').then(convert(queryClient))
            : route.id === 'users'
              ? import('./routes/app/users').then(convert(queryClient))
              : route.id === 'audit'
                ? import('./routes/app/audit').then(convert(queryClient))
                : import('./routes/app/module-entry').then(
                    convert(queryClient),
                  ),
      })),
    ),
  },
  {
    path: '*',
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
