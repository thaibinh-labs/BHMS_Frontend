import { QueryClient, useQueryClient } from '@tanstack/react-query';
import { useMemo, type ComponentType } from 'react';
import {
  createBrowserRouter,
  type RouteObject,
  type LoaderFunction,
  type ActionFunction,
} from 'react-router';
import { RouterProvider } from 'react-router/dom';

import { appPageCatalog, dedicatedPageContracts } from '@/app/page-catalog';
import type { AppRouteMetadata } from '@/app/route-catalog';
import { RouteErrorFallback } from '@/components/errors/main';
import { paths } from '@/config/paths';
import { ProtectedRoute } from '@/lib/auth';

type LazyRouteModule = {
  default: ComponentType;
  clientLoader?: (queryClient: QueryClient) => LoaderFunction;
  clientAction?: (queryClient: QueryClient) => ActionFunction;
} & Pick<
  RouteObject,
  'ErrorBoundary' | 'errorElement' | 'handle' | 'shouldRevalidate'
>;

type RouteModuleLoader = () => Promise<LazyRouteModule>;

const loadModuleEntry: RouteModuleLoader = () =>
  import('./routes/app/module-entry');
const appRouteLoaders: Record<AppRouteMetadata['id'], RouteModuleLoader> = {
  dashboard: loadModuleEntry,
  'property-room': () => import('./routes/app/properties'),
  'tenant-occupancy': loadModuleEntry,
  'contract-deposit': loadModuleEntry,
  'meter-service': loadModuleEntry,
  'invoice-payment-debt': loadModuleEntry,
  users: () => import('./routes/app/users'),
  access: () => import('./routes/app/access'),
  audit: () => import('./routes/app/audit'),
};

const convert = (queryClient: QueryClient) => (module: LazyRouteModule) => {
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
      lazy: () => appRouteLoaders[routeId]().then(convert(queryClient)),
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
