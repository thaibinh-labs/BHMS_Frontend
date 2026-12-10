import type { QueryClient } from '@tanstack/react-query';
import type { ComponentType } from 'react';
import type { ActionFunction, LoaderFunction, RouteObject } from 'react-router';

import type { PagePattern, PageWidth } from '@/components/layouts/page-types';
import { appPagePaths, type AppPageId } from '@/config/paths';
import { translate } from '@/lib/i18n/instance';
import type { Translate, MessageKey } from '@/lib/i18n/resources';

import { getAppRouteDefinition, type AppRouteMetadata } from './route-catalog';

export type { PagePattern, PageWidth } from '@/components/layouts/page-types';

/** Target contract only: registration does not certify a migrated PageShell. */
export type PageContract =
  | {
      shell: 'app' | 'auth' | 'recovery';
      pattern: PagePattern;
      titleKey: MessageKey;
      width: PageWidth;
    }
  | {
      shell: 'none';
      exemption: 'redirect';
    };

/** A route module: the page component plus optional React Router route exports. */
export type LazyRouteModule = {
  default: ComponentType;
  clientLoader?: (queryClient: QueryClient) => LoaderFunction;
  clientAction?: (queryClient: QueryClient) => ActionFunction;
} & Pick<
  RouteObject,
  'ErrorBoundary' | 'errorElement' | 'handle' | 'shouldRevalidate'
>;
export type RouteModuleLoader = () => Promise<LazyRouteModule>;

export type AppPageRegistration = {
  id: AppPageId;
  routeId: AppRouteMetadata['id'];
  path: string;
  page: Extract<PageContract, { shell: 'app' | 'auth' | 'recovery' }> & {
    shell: 'app';
  };
  /** Each page is its own lazy chunk. */
  load: RouteModuleLoader;
};

/**
 * One terminal page. Its path comes from `appPagePaths`; a page without a title is the
 * module's base page and takes the module label.
 */
const page = (
  id: AppPageId,
  routeId: AppRouteMetadata['id'],
  {
    titleKey,
    ...presentation
  }: Omit<AppPageRegistration['page'], 'shell' | 'titleKey'> & {
    titleKey?: MessageKey;
  },
  load: RouteModuleLoader,
): AppPageRegistration => ({
  id,
  routeId,
  path: appPagePaths[id],
  page: {
    shell: 'app',
    titleKey: titleKey ?? getAppRouteDefinition(routeId).labelKey,
    ...presentation,
  },
  load,
});

const dashboard: RouteModuleLoader = () => import('./routes/app/dashboard');
const report: RouteModuleLoader = () => import('./routes/app/reports/report');

// shortcut: Property pages share one dispatcher, because `propertyRouteContext` also
// serves the Property switcher, context and return links; split it when those read the
// matched route instead.
const properties: RouteModuleLoader = () => import('./routes/app/properties');

/** One registration per terminal app route; migration IDs live only in documentation. */
export const appPageCatalog = [
  page(
    'dashboard',
    'dashboard',
    { pattern: 'dashboard', width: 'fluid' },
    dashboard,
  ),
  page(
    'report',
    'dashboard',
    { pattern: 'list', titleKey: 'reports:reports', width: 'fluid' },
    report,
  ),
  page(
    'properties',
    'property-room',
    { pattern: 'list', width: 'fluid' },
    properties,
  ),
  page(
    'propertyCreate',
    'property-room',
    { pattern: 'form', titleKey: 'common:createProperty', width: 'narrow' },
    properties,
  ),
  page(
    'property',
    'property-room',
    { pattern: 'detail', titleKey: 'common:propertyDetails', width: 'wide' },
    properties,
  ),
  page(
    'rooms',
    'property-room',
    { pattern: 'list', titleKey: 'common:rooms', width: 'fluid' },
    properties,
  ),
  page(
    'roomCreate',
    'property-room',
    { pattern: 'form', titleKey: 'common:createRoom', width: 'narrow' },
    properties,
  ),
  page(
    'room',
    'property-room',
    { pattern: 'detail', titleKey: 'common:roomDetails', width: 'wide' },
    properties,
  ),
  page(
    'buildingCreate',
    'property-room',
    { pattern: 'form', titleKey: 'common:createBuilding', width: 'narrow' },
    properties,
  ),
  page(
    'building',
    'property-room',
    { pattern: 'detail', titleKey: 'common:buildingDetails', width: 'wide' },
    properties,
  ),
  page(
    'floorCreate',
    'property-room',
    { pattern: 'form', titleKey: 'common:createFloor', width: 'narrow' },
    properties,
  ),
  page(
    'floor',
    'property-room',
    { pattern: 'detail', titleKey: 'common:floorDetails', width: 'wide' },
    properties,
  ),
  page(
    'tenants',
    'tenant-occupancy',
    { pattern: 'list', width: 'fluid' },
    () => import('./routes/app/tenants/list'),
  ),
  page(
    'tenantCreate',
    'tenant-occupancy',
    { pattern: 'form', titleKey: 'tenants:createTenant', width: 'narrow' },
    () => import('./routes/app/tenants/create'),
  ),
  page(
    'tenantLink',
    'tenant-occupancy',
    { pattern: 'list', titleKey: 'tenants:linkExistingTenant', width: 'fluid' },
    () => import('./routes/app/tenants/link'),
  ),
  page(
    'tenant',
    'tenant-occupancy',
    { pattern: 'detail', titleKey: 'tenants:tenantDetails', width: 'wide' },
    () => import('./routes/app/tenants/detail'),
  ),
  page(
    'tenantEdit',
    'tenant-occupancy',
    { pattern: 'form', titleKey: 'tenants:editTenant', width: 'narrow' },
    () => import('./routes/app/tenants/edit'),
  ),
  page(
    'contracts',
    'contract-deposit',
    { pattern: 'list', width: 'fluid' },
    () => import('./routes/app/contracts/list'),
  ),
  page(
    'contractCreate',
    'contract-deposit',
    { pattern: 'form', titleKey: 'contracts:createContract', width: 'narrow' },
    () => import('./routes/app/contracts/create'),
  ),
  page(
    'contract',
    'contract-deposit',
    { pattern: 'detail', titleKey: 'contracts:contractDetails', width: 'wide' },
    () => import('./routes/app/contracts/detail'),
  ),
  page(
    'billing',
    'meter-service',
    { pattern: 'list', width: 'fluid' },
    () => import('./routes/app/billing/index'),
  ),
  page(
    'billingPeriod',
    'meter-service',
    { pattern: 'detail', titleKey: 'billing:periodDetails', width: 'wide' },
    () => import('./routes/app/billing/period'),
  ),
  page(
    'billingServices',
    'meter-service',
    { pattern: 'list', titleKey: 'billing:servicesAndPrices', width: 'fluid' },
    () => import('./routes/app/billing/services'),
  ),
  page(
    'billingService',
    'meter-service',
    { pattern: 'detail', titleKey: 'billing:serviceDetails', width: 'wide' },
    () => import('./routes/app/billing/service'),
  ),
  page(
    'billingMeters',
    'meter-service',
    { pattern: 'list', titleKey: 'billing:meters', width: 'fluid' },
    () => import('./routes/app/billing/meters'),
  ),
  page(
    'billingMeter',
    'meter-service',
    { pattern: 'detail', titleKey: 'billing:meterDetails', width: 'wide' },
    () => import('./routes/app/billing/meter'),
  ),
  page(
    'invoices',
    'invoice-payment-debt',
    { pattern: 'list', width: 'fluid' },
    () => import('./routes/app/invoices/list'),
  ),
  page(
    'invoice',
    'invoice-payment-debt',
    { pattern: 'detail', titleKey: 'invoices:invoiceDetails', width: 'wide' },
    () => import('./routes/app/invoices/detail'),
  ),
  page(
    'invoiceEdit',
    'invoice-payment-debt',
    { pattern: 'form', titleKey: 'invoices:editDraft', width: 'wide' },
    () => import('./routes/app/invoices/edit'),
  ),
  page(
    'payments',
    'invoice-payment-debt',
    { pattern: 'list', titleKey: 'invoices:payments', width: 'fluid' },
    () => import('./routes/app/invoices/payments'),
  ),
  page(
    'payment',
    'invoice-payment-debt',
    { pattern: 'detail', titleKey: 'invoices:paymentDetails', width: 'wide' },
    () => import('./routes/app/invoices/payment'),
  ),
  page(
    'debt',
    'invoice-payment-debt',
    { pattern: 'list', titleKey: 'invoices:debt', width: 'fluid' },
    () => import('./routes/app/invoices/debt'),
  ),
  page(
    'users',
    'users',
    { pattern: 'list', width: 'fluid' },
    () => import('./routes/app/users/list'),
  ),
  page(
    'userCreate',
    'users',
    { pattern: 'wizard', titleKey: 'common:createUser', width: 'narrow' },
    () => import('./routes/app/users/create'),
  ),
  page(
    'user',
    'users',
    { pattern: 'detail', titleKey: 'app:userDetails', width: 'wide' },
    () => import('./routes/app/users/detail'),
  ),
  page(
    'audit',
    'audit',
    { pattern: 'list', width: 'fluid' },
    () => import('./routes/app/audit/list'),
  ),
  page(
    'auditEvent',
    'audit',
    { pattern: 'detail', titleKey: 'common:eventDetails', width: 'wide' },
    () => import('./routes/app/audit/detail'),
  ),
] as const satisfies readonly AppPageRegistration[];

export const dedicatedPageContracts = {
  home: { shell: 'none', exemption: 'redirect' },
  login: {
    shell: 'auth',
    pattern: 'form',
    titleKey: 'common:signIn',
    width: 'narrow',
  },
  notFound: {
    shell: 'recovery',
    pattern: 'state',
    titleKey: 'app:pageNotFound',
    width: 'narrow',
  },
} as const satisfies Record<string, PageContract>;

export const getAppPages = (t: Translate = translate) =>
  appPageCatalog.map((registration) => ({
    ...registration,
    page: { ...registration.page, title: t(registration.page.titleKey) },
  }));

export const getDedicatedPageContracts = (t: Translate = translate) => ({
  home: dedicatedPageContracts.home,
  login: {
    ...dedicatedPageContracts.login,
    title: t(dedicatedPageContracts.login.titleKey),
  },
  notFound: {
    ...dedicatedPageContracts.notFound,
    title: t(dedicatedPageContracts.notFound.titleKey),
  },
});
