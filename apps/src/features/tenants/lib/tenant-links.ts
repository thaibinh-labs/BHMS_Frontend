import { appHref } from '@/config/paths';

/** Tenant pages live under the selected Property; the Property travels in the query string. */
export const tenantsHref = (propertyId: string) =>
  appHref('tenants', {}, { propertyId });

export const tenantCreateHref = (propertyId: string) =>
  appHref('tenantCreate', {}, { propertyId });

export const tenantLinkHref = (propertyId: string) =>
  appHref('tenantLink', {}, { propertyId });

export const tenantDetailHref = (propertyId: string, tenantId: string) =>
  appHref('tenant', { tenantId }, { propertyId });

export const tenantEditHref = (propertyId: string, tenantId: string) =>
  appHref('tenantEdit', { tenantId }, { propertyId });
