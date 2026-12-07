import { appHref } from '@/config/paths';

/** Invoice pages live under the selected Property; the Property travels in the query string. */
export const invoicesHref = (propertyId: string) =>
  appHref('invoices', {}, { propertyId });

export const invoiceDetailHref = (propertyId: string, invoiceId: string) =>
  appHref('invoice', { invoiceId }, { propertyId });

export const invoiceEditHref = (propertyId: string, invoiceId: string) =>
  appHref('invoiceEdit', { invoiceId }, { propertyId });
