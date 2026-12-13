import { QueryClient, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router';
import { RouterProvider } from 'react-router/dom';

import {
  appPageCatalog,
  dedicatedPageContracts,
  type LazyRouteModule,
  type RouteModuleLoader,
} from '@/app/page-catalog';
import { appRouteCatalog, type AppRouteMetadata } from '@/app/route-catalog';
import { RouteErrorFallback } from '@/components/errors/main';
import { paths } from '@/config/paths';
import { ProtectedRoute } from '@/lib/auth';
import { loadNamespaces } from '@/lib/i18n/instance';
import type { ModuleNamespace } from '@/lib/i18n/resources';

// Module layouts wrap every page of their module inside the catalog guard.
const moduleLayouts: Partial<
  Record<AppRouteMetadata['id'], RouteModuleLoader>
> = {
  'tenant-occupancy': () => import('./routes/app/tenants/layout'),
  'contract-deposit': () => import('./routes/app/contracts/layout'),
  'meter-service': () => import('./routes/app/billing/layout'),
  'invoice-payment-debt': () => import('./routes/app/invoices/layout'),
  audit: () => import('./routes/app/audit/layout'),
};

// Locale namespaces each module's pages render. Property, Tenant and Contract pages embed
// each other's sections, the Room page shows its Meters and the Contract page its invoices,
// so they share one set.
const propertyTenantContract: ModuleNamespace[] = [
  'properties',
  'tenants',
  'contracts',
  'billing',
  'invoices',
];
const moduleNamespaces: Partial<
  Record<AppRouteMetadata['id'], ModuleNamespace[]>
> = {
  'property-room': propertyTenantContract,
  'tenant-occupancy': propertyTenantContract,
  'contract-deposit': propertyTenantContract,
  'meter-service': ['billing'],
  'invoice-payment-debt': ['invoices'],
  users: ['users', 'access'],
  audit: ['audit', 'access'],
  dashboard: ['reports'],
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
        const loadLayout = moduleLayouts[id];
        const pages: RouteObject[] = appPageCatalog
          .filter(({ routeId }) => routeId === id)
          .map(({ path, routeId, page, load }) => ({
            path,
            handle: { routeId, page },
            lazy: () =>
              Promise.all([
                load(),
                loadNamespaces(moduleNamespaces[routeId] ?? []),
              ]).then(([module]) => convert(queryClient)(module)),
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
