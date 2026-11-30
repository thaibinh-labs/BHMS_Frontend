import { appHref } from '@/config/paths';

/** Billing pages live under the selected Property; the Property travels in the query string. */
export const billingHref = (propertyId: string) =>
  appHref('billing', {}, { propertyId });

export const servicesHref = (propertyId: string) =>
  appHref('billingServices', {}, { propertyId });

export const serviceDetailHref = (propertyId: string, serviceId: string) =>
  appHref('billingService', { serviceId }, { propertyId });

export const metersHref = (
  propertyId: string,
  filters: Record<string, string> = {},
) => appHref('billingMeters', {}, { propertyId, ...filters });

export const meterDetailHref = (propertyId: string, meterId: string) =>
  appHref('billingMeter', { meterId }, { propertyId });

export const periodDetailHref = (propertyId: string, periodId: string) =>
  appHref('billingPeriod', { periodId }, { propertyId });
