import { generatePath } from 'react-router';

export const paths = {
  home: {
    path: '/',
    getHref: () => '/',
  },
  auth: {
    login: {
      path: '/login',
      getHref: (redirectTo?: string | null | undefined) =>
        `/login${redirectTo ? `?redirectTo=${encodeURIComponent(redirectTo)}` : ''}`,
    },
  },
  app: {
    root: {
      path: '/app',
      getHref: () => '/app',
    },
  },
} as const;

/** Every page under `/app`, by id. Catalogs, the router and link helpers read these. */
export const appPagePaths = {
  dashboard: '',
  properties: 'properties',
  propertyCreate: 'properties/new',
  property: 'properties/:propertyId',
  rooms: 'properties/:propertyId/rooms',
  roomCreate: 'properties/:propertyId/rooms/new',
  room: 'properties/:propertyId/rooms/:roomId',
  buildingCreate: 'properties/:propertyId/buildings/new',
  building: 'properties/:propertyId/buildings/:buildingId',
  floorCreate: 'properties/:propertyId/buildings/:buildingId/floors/new',
  floor: 'properties/:propertyId/buildings/:buildingId/floors/:floorId',
  tenants: 'tenants',
  tenantCreate: 'tenants/new',
  tenantLink: 'tenants/link',
  tenant: 'tenants/:tenantId',
  tenantEdit: 'tenants/:tenantId/edit',
  contracts: 'contracts',
  contractCreate: 'contracts/new',
  contract: 'contracts/:contractId',
  billing: 'billing',
  billingPeriod: 'billing/periods/:periodId',
  billingServices: 'billing/services',
  billingService: 'billing/services/:serviceId',
  billingMeters: 'billing/meters',
  billingMeter: 'billing/meters/:meterId',
  invoices: 'invoices',
  payments: 'invoices/payments',
  payment: 'invoices/payments/:paymentId',
  debt: 'invoices/debt',
  invoice: 'invoices/:invoiceId',
  invoiceEdit: 'invoices/:invoiceId/edit',
  users: 'users',
  userCreate: 'users/new',
  user: 'users/:userId',
  audit: 'audit',
  auditEvent: 'audit/:eventId',
  report: 'reports/:report',
} as const;

export type AppPageId = keyof typeof appPagePaths;
type PageParams<Id extends AppPageId> = Parameters<
  typeof generatePath<(typeof appPagePaths)[Id]>
>[1];

/** The URL of an app page; `search` values that are undefined are left out. */
export const appHref = <Id extends AppPageId>(
  id: Id,
  params?: PageParams<Id>,
  search: Record<string, string | undefined> = {},
) => {
  const path = generatePath(appPagePaths[id], params);
  const query = new URLSearchParams(
    Object.entries(search).filter(
      (entry): entry is [string, string] => entry[1] !== undefined,
    ),
  ).toString();

  return `/app${path && `/${path}`}${query && `?${query}`}`;
};
