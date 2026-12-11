import { appHref } from '@/config/paths';

/**
 * Where a report row opens: the page of the module that owns the record, inside the row's own
 * Property, so the header switches to that Property and every action works as it does from the menu.
 */
export const recordLinks = {
  room: (propertyId: string, roomId: string) =>
    appHref('room', { propertyId, roomId }, { propertyId }),
  contract: (propertyId: string, contractId: string, tab?: string) =>
    appHref('contract', { contractId }, { propertyId, tab }),
  invoice: (propertyId: string, invoiceId: string) =>
    appHref('invoice', { invoiceId }, { propertyId }),
  payment: (propertyId: string, paymentId: string) =>
    appHref('payment', { paymentId }, { propertyId }),
  tenant: (propertyId: string, tenantId: string) =>
    appHref('tenant', { tenantId }, { propertyId }),
};

type PropertyNames = readonly {
  propertyId: string;
  code: string;
  name: string;
}[];

/** Titles each run of rows with its Property, as "A · Khu trọ An Bình" once the name is known. */
export const propertyGroups = <
  Row extends { propertyId: string; propertyCode: string },
>(
  properties: PropertyNames = [],
) => ({
  key: (row: Row) => row.propertyId,
  title: (row: Row) => {
    const property = properties.find(
      (item) => item.propertyId === row.propertyId,
    );

    return property ? `${property.code} · ${property.name}` : row.propertyCode;
  },
});
