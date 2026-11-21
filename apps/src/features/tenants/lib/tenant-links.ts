/** Tenant pages live under the selected Property; the Property travels in the query string. */
const scoped = (path: string, propertyId: string) =>
  `${path}?${new URLSearchParams({ propertyId })}`;

export const tenantsHref = (propertyId: string) =>
  scoped('/app/tenants', propertyId);

export const tenantCreateHref = (propertyId: string) =>
  scoped('/app/tenants/new', propertyId);

export const tenantLinkHref = (propertyId: string) =>
  scoped('/app/tenants/link', propertyId);

export const tenantDetailHref = (propertyId: string, tenantId: string) =>
  scoped(`/app/tenants/${tenantId}`, propertyId);

export const tenantEditHref = (propertyId: string, tenantId: string) =>
  scoped(`/app/tenants/${tenantId}/edit`, propertyId);
