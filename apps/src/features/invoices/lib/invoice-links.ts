import { appHref } from '@/config/paths';

/** Invoice pages live under the selected Property; the Property travels in the query string. */
export const invoicesHref = (propertyId: string) =>
  appHref('invoices', {}, { propertyId });
