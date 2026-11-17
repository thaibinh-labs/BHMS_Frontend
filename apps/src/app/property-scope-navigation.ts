import {
  propertyHref,
  roomsHref,
} from '@/features/properties/navigation/property-links';
import { propertyRouteContext } from '@/features/properties/navigation/property-route-context';
import { translate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';

import { getAppRoutes, type AppRouteMetadata } from './route-catalog';

type ScopeSwitchPolicy = {
  clearSearch: boolean;
};

const scopeSwitchPolicies: Partial<
  Record<AppRouteMetadata['id'], ScopeSwitchPolicy>
> = {
  audit: { clearSearch: true },
  access: { clearSearch: false },
  // A Tenant belongs to one Property context, so a switch returns to the list.
  'tenant-occupancy': { clearSearch: true },
};

/** Computes navigation only; PropertyContext owns authority and dirty/busy guards. */
export const propertyScopeSwitchHref = (
  location: {
    pathname: string;
    search: string;
  },
  propertyId: string | null,
  t: Translate = translate,
) => {
  const management = propertyRouteContext(location.pathname, location.search);
  if (
    management.kind === 'selected' &&
    ['room-list', 'room-create', 'room-detail'].includes(management.target)
  )
    return propertyId ? roomsHref(propertyId) : '/app/properties';
  if (management.kind !== 'other')
    return propertyId ? propertyHref(propertyId) : '/app/properties';
  const route = getAppRoutes(t).find(
    ({ href }) =>
      location.pathname === href ||
      (href !== '/app' && location.pathname.startsWith(`${href}/`)),
  );
  const policy = route ? scopeSwitchPolicies[route.id] : undefined;
  const next = new URLSearchParams(policy?.clearSearch ? '' : location.search);
  [
    'scope',
    'propertyId',
    'page',
    'q',
    'tab',
    'returnTo',
    'buildingId',
    'floorId',
    'status',
    'pageSize',
  ].forEach((key) => next.delete(key));
  if (propertyId) next.set('propertyId', propertyId);
  else next.set('scope', 'all');
  const path = route && policy ? route.href : location.pathname;

  return `${path}?${next}`;
};
