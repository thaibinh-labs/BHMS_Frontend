/** Contract pages live under the selected Property; the Property travels in the query string. */
const scoped = (
  path: string,
  propertyId: string,
  extra: Record<string, string> = {},
) => `${path}?${new URLSearchParams({ propertyId, ...extra })}`;

export const contractsHref = (propertyId: string) =>
  scoped('/app/contracts', propertyId);

export const contractCreateHref = (propertyId: string) =>
  scoped('/app/contracts/new', propertyId);

export const contractDetailHref = (
  propertyId: string,
  contractId: string,
  tab?: string,
) => scoped(`/app/contracts/${contractId}`, propertyId, tab ? { tab } : {});
