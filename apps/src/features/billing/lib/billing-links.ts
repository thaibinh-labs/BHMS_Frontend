import { appHref } from '@/config/paths';

/** Billing pages live under the selected Property; the Property travels in the query string. */
export const billingHref = (propertyId: string) =>
  appHref('billing', {}, { propertyId });

export const servicesHref = (propertyId: string) =>
  appHref('billingServices', {}, { propertyId });

export const serviceDetailHref = (propertyId: string, serviceId: string) =>
  appHref('billingService', { serviceId }, { propertyId });
