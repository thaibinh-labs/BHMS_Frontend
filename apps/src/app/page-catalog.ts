import type { PagePattern, PageWidth } from '@/components/layouts/page-types';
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

export type AppPageRegistration = {
  routeId: AppRouteMetadata['id'];
  path: string;
  page: Extract<PageContract, { shell: 'app' | 'auth' | 'recovery' }> & {
    shell: 'app';
  };
};

/** Module paths and default titles are owned by route-catalog. */
const basePage = (
  routeId: AppRouteMetadata['id'],
  pattern: PagePattern,
  width: PageWidth,
): AppPageRegistration => {
  const route = getAppRouteDefinition(routeId);

  return {
    routeId,
    path: route.path,
    page: { shell: 'app', pattern, titleKey: route.labelKey, width },
  };
};

/** Child segments and task titles are explicit; the module prefix has one owner. */
const childPage = (
  routeId: AppRouteMetadata['id'],
  childPath: string,
  presentation: Omit<AppPageRegistration['page'], 'shell'>,
): AppPageRegistration => ({
  routeId,
  path: [getAppRouteDefinition(routeId).path, childPath]
    .filter(Boolean)
    .join('/'),
  page: { shell: 'app', ...presentation },
});

/** One registration per terminal app route; migration IDs live only in documentation. */
export const appPageCatalog = [
  basePage('dashboard', 'state', 'fluid'),
  basePage('property-room', 'list', 'fluid'),
  childPage('property-room', 'new', {
    pattern: 'form',
    titleKey: 'common:createProperty',
    width: 'narrow',
  }),
  childPage('property-room', ':propertyId', {
    pattern: 'detail',
    titleKey: 'common:propertyDetails',
    width: 'wide',
  }),
  childPage('property-room', ':propertyId/rooms', {
    pattern: 'list',
    titleKey: 'common:rooms',
    width: 'fluid',
  }),
  childPage('property-room', ':propertyId/rooms/new', {
    pattern: 'form',
    titleKey: 'common:createRoom',
    width: 'narrow',
  }),
  childPage('property-room', ':propertyId/rooms/:roomId', {
    pattern: 'detail',
    titleKey: 'common:roomDetails',
    width: 'wide',
  }),
  childPage('property-room', ':propertyId/buildings/new', {
    pattern: 'form',
    titleKey: 'common:createBuilding',
    width: 'narrow',
  }),
  childPage('property-room', ':propertyId/buildings/:buildingId', {
    pattern: 'detail',
    titleKey: 'common:buildingDetails',
    width: 'wide',
  }),
  childPage('property-room', ':propertyId/buildings/:buildingId/floors/new', {
    pattern: 'form',
    titleKey: 'common:createFloor',
    width: 'narrow',
  }),
  childPage(
    'property-room',
    ':propertyId/buildings/:buildingId/floors/:floorId',
    { pattern: 'detail', titleKey: 'common:floorDetails', width: 'wide' },
  ),
  basePage('tenant-occupancy', 'list', 'fluid'),
  childPage('tenant-occupancy', 'new', {
    pattern: 'form',
    titleKey: 'tenants:createTenant',
    width: 'narrow',
  }),
  childPage('tenant-occupancy', 'link', {
    pattern: 'list',
    titleKey: 'tenants:linkExistingTenant',
    width: 'fluid',
  }),
  childPage('tenant-occupancy', ':tenantId', {
    pattern: 'detail',
    titleKey: 'tenants:tenantDetails',
    width: 'wide',
  }),
  childPage('tenant-occupancy', ':tenantId/edit', {
    pattern: 'form',
    titleKey: 'tenants:editTenant',
    width: 'narrow',
  }),
  basePage('contract-deposit', 'list', 'fluid'),
  childPage('contract-deposit', 'new', {
    pattern: 'form',
    titleKey: 'contracts:createContract',
    width: 'narrow',
  }),
  childPage('contract-deposit', ':contractId', {
    pattern: 'detail',
    titleKey: 'contracts:contractDetails',
    width: 'wide',
  }),
  basePage('meter-service', 'state', 'fluid'),
  basePage('invoice-payment-debt', 'state', 'fluid'),
  basePage('users', 'list', 'fluid'),
  childPage('users', 'new', {
    pattern: 'wizard',
    titleKey: 'common:createUser',
    width: 'narrow',
  }),
  childPage('users', ':userId', {
    pattern: 'detail',
    titleKey: 'app:userDetails',
    width: 'wide',
  }),
  basePage('access', 'list', 'fluid'),
  childPage('access', 'users/:userId', {
    pattern: 'form',
    titleKey: 'app:userAccess',
    width: 'wide',
  }),
  childPage('access', 'members/:userId', {
    pattern: 'form',
    titleKey: 'common:memberAccess',
    width: 'wide',
  }),
  // Preserve the existing roleId === 'new' create mode and route parameters.
  childPage('access', 'roles/:roleId', {
    pattern: 'form',
    titleKey: 'common:role',
    width: 'wide',
  }),
  basePage('audit', 'list', 'fluid'),
  childPage('audit', ':eventId', {
    pattern: 'detail',
    titleKey: 'common:eventDetails',
    width: 'wide',
  }),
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
