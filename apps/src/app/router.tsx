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
import { appRouteCatalog, type AppRouteMetadata } from '@/app/route-catalog';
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

type AppRouteModule = {
  page: RouteModuleLoader;
  layout?: RouteModuleLoader;
};

const appRouteModules: Record<AppRouteMetadata['id'], AppRouteModule> = {
  dashboard: { page: loadModuleEntry },
  'property-room': { page: () => import('./routes/app/properties') },
  'tenant-occupancy': { page: () => import('./routes/app/tenants') },
  'contract-deposit': { page: () => import('./routes/app/contracts') },
  'meter-service': { page: loadModuleEntry },
  'invoice-payment-debt': { page: loadModuleEntry },
  users: { page: () => import('./routes/app/users') },
  access: { page: () => import('./routes/app/access') },
  audit: {
    page: () => import('./routes/app/audit'),
    layout: () => import('./routes/app/audit-layout'),
  },
};

// Placeholders show their own unavailable state, and Property collections authorize
// per Property inside the page, so only available, non-collection routes get the guard.
const isGuardedByCatalog = ({
  availability,
  authorization,
}: Pick<AppRouteMetadata, 'availability' | 'authorization'>) =>
  availability === 'available' && authorization !== 'collection';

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
    ErrorBoundary: RouteErrorFallback,
  },
  {
    path: paths.auth.login.path,
    handle: { page: dedicatedPageContracts.login },
    lazy: () => import('./routes/auth/login').then(convert(queryClient)),
    ErrorBoundary: RouteErrorFallback,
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
    children: appRouteCatalog
      .flatMap((entry): RouteObject[] => {
        const { id } = entry;
        const { page: loadPage, layout: loadLayout } = appRouteModules[id];
        const pages: RouteObject[] = appPageCatalog
          .filter(({ routeId }) => routeId === id)
          .map(({ path, routeId, page }) => ({
            path,
            handle: { routeId, page },
            lazy: () => loadPage().then(convert(queryClient)),
          }));

        const routes = loadLayout
          ? [
              {
                lazy: () => loadLayout().then(convert(queryClient)),
                children: pages,
              },
            ]
          : pages;

        return isGuardedByCatalog(entry)
          ? [
              {
                lazy: () =>
                  import('./routes/app/administration-route').then(
                    ({ CatalogGuard }) => ({
                      Component: () => <CatalogGuard routeId={id} />,
                    }),
                  ),
                children: routes,
              },
            ]
          : routes;
      })
      .concat({
        path: '*',
        handle: { page: dedicatedPageContracts.notFound },
        lazy: () => import('./routes/app/not-found').then(convert(queryClient)),
      }),
  },
  {
    path: '*',
    handle: { page: dedicatedPageContracts.notFound },
    lazy: () => import('./routes/not-found').then(convert(queryClient)),
    ErrorBoundary: RouteErrorFallback,
  },
];

export const createAppRouter = (queryClient: QueryClient) =>
  createBrowserRouter(createAppRoutes(queryClient));

export const AppRouter = () => {
  const queryClient = useQueryClient();

  const router = useMemo(() => createAppRouter(queryClient), [queryClient]);

  return <RouterProvider router={router} />;
};
