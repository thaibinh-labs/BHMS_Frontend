import {
  Building2,
  FileText,
  Gauge,
  LayoutDashboard,
  ScrollText,
  ReceiptText,
  ShieldCheck,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';

import type { CapabilityKey } from '@/lib/capabilities';
import { translate } from '@/lib/i18n/instance';
import type { Translate, MessageKey } from '@/lib/i18n/resources';
import type { PropertyContextValue } from '@/lib/property-context';
import { canAny, type CurrentActor } from '@/lib/session/session-contract';

export type NavigationSection = 'operations' | 'reports' | 'administration';
export type PropertyScopeRequirement = 'none' | 'optional' | 'required';
export type RouteAvailability = 'available' | 'unavailable';

export type AppRouteMetadata = {
  id:
    | 'dashboard'
    | 'property-room'
    | 'tenant-occupancy'
    | 'contract-deposit'
    | 'meter-service'
    | 'invoice-payment-debt'
    | 'users'
    | 'access'
    | 'audit';
  path: string;
  href: string;
  label: string;
  navigationSection: NavigationSection;
  icon: LucideIcon;
  breadcrumb: 'root' | 'include';
  requiredCapabilities: readonly CapabilityKey[];
  propertyScope: PropertyScopeRequirement;
  availability: RouteAvailability;
  authorization: 'global' | 'contextual' | 'placeholder' | 'collection';
};

export type AppRouteDefinition = Omit<AppRouteMetadata, 'label'> & {
  labelKey: MessageKey;
};

export const appRouteCatalog: readonly AppRouteDefinition[] = [
  {
    id: 'dashboard',
    path: '',
    href: '/app',
    labelKey: 'app:overviewAndReports',
    navigationSection: 'reports',
    icon: LayoutDashboard,
    breadcrumb: 'root',
    requiredCapabilities: ['report.operational.read'],
    propertyScope: 'optional',
    availability: 'unavailable',
    authorization: 'placeholder',
  },
  {
    id: 'property-room',
    path: 'properties',
    href: '/app/properties',
    labelKey: 'common:propertiesAndRooms',
    navigationSection: 'operations',
    icon: Building2,
    breadcrumb: 'include',
    requiredCapabilities: ['property.read'],
    propertyScope: 'optional',
    availability: 'available',
    authorization: 'collection',
  },
  {
    id: 'tenant-occupancy',
    path: 'tenants',
    href: '/app/tenants',
    labelKey: 'app:tenantsAndOccupancy',
    navigationSection: 'operations',
    icon: UsersRound,
    breadcrumb: 'include',
    requiredCapabilities: ['tenant.read'],
    propertyScope: 'required',
    availability: 'unavailable',
    authorization: 'placeholder',
  },
  {
    id: 'contract-deposit',
    path: 'contracts',
    href: '/app/contracts',
    labelKey: 'app:contractsAndDeposits',
    navigationSection: 'operations',
    icon: FileText,
    breadcrumb: 'include',
    requiredCapabilities: ['contract.read'],
    propertyScope: 'required',
    availability: 'unavailable',
    authorization: 'placeholder',
  },
  {
    id: 'meter-service',
    path: 'meters',
    href: '/app/meters',
    labelKey: 'common:utilitiesAndServices',
    navigationSection: 'operations',
    icon: Gauge,
    breadcrumb: 'include',
    requiredCapabilities: ['property.read'],
    propertyScope: 'required',
    availability: 'unavailable',
    authorization: 'placeholder',
  },
  {
    id: 'invoice-payment-debt',
    path: 'invoices',
    href: '/app/invoices',
    labelKey: 'app:invoicesPaymentsAndDebt',
    navigationSection: 'operations',
    icon: ReceiptText,
    breadcrumb: 'include',
    requiredCapabilities: ['invoice.read'],
    propertyScope: 'required',
    availability: 'unavailable',
    authorization: 'placeholder',
  },
  {
    id: 'users',
    path: 'users',
    href: '/app/users',
    labelKey: 'common:users',
    navigationSection: 'administration',
    icon: UsersRound,
    breadcrumb: 'include',
    requiredCapabilities: ['access.users.manage'],
    propertyScope: 'none',
    availability: 'available',
    authorization: 'global',
  },
  {
    id: 'access',
    path: 'access',
    href: '/app/access',
    labelKey: 'common:access',
    navigationSection: 'administration',
    icon: ShieldCheck,
    breadcrumb: 'include',
    requiredCapabilities: ['access.users.manage', 'access.roles.manage'],
    propertyScope: 'optional',
    availability: 'available',
    authorization: 'contextual',
  },
  {
    id: 'audit',
    path: 'audit',
    href: '/app/audit',
    labelKey: 'common:auditLog',
    navigationSection: 'administration',
    icon: ScrollText,
    breadcrumb: 'include',
    requiredCapabilities: ['audit.read'],
    propertyScope: 'optional',
    availability: 'available',
    authorization: 'contextual',
  },
] as const;

export const getAppRouteDefinition = (id: AppRouteMetadata['id']) => {
  const route = appRouteCatalog.find((candidate) => candidate.id === id);
  if (!route) throw new Error(`Unknown application route: ${id}`);

  return route;
};

export const getAppRoutes = (
  t: Translate = translate,
): readonly AppRouteMetadata[] =>
  appRouteCatalog.map((route) => ({ ...route, label: t(route.labelKey) }));

export const getAppRoute = (
  id: AppRouteMetadata['id'],
  t: Translate = translate,
) => {
  const route = getAppRoutes(t).find((candidate) => candidate.id === id);
  if (!route) throw new Error(`Unknown application route: ${id}`);

  return route;
};

export const getNavigationItems = (
  surface: 'sidebar' | 'mobile',
  t: Translate = translate,
) => getAppRoutes(t).map((route) => ({ ...route, surface }));

/** Viewing an unavailable placeholder does not establish Property access. */
export const canViewAppRoute = (
  actor: CurrentActor | null,
  route: Omit<AppRouteMetadata, 'label'>,
  context?: Pick<PropertyContextValue, 'can'> | null,
) => {
  if (!actor?.isActive) return false;
  if (route.authorization === 'collection') return true;

  if (
    route.authorization === 'placeholder' &&
    route.availability === 'unavailable'
  ) {
    return true;
  }

  if (route.authorization === 'global') {
    return (
      actor.hasGlobalPropertyAccess && canAny(actor, route.requiredCapabilities)
    );
  }

  if (context) return route.requiredCapabilities.some(context.can);

  return (
    actor.hasGlobalPropertyAccess && canAny(actor, route.requiredCapabilities)
  );
};

export const isUsersRoute = (pathname: string) =>
  /^\/app\/users(?:\/|$)/.test(pathname);

export const getAppRouteHref = (
  route: AppRouteMetadata,
  contextSearch: string,
) =>
  `${route.href}${route.authorization === 'global' ? '?scope=all' : contextSearch}`;

export const getBreadcrumbs = (route: AppRouteMetadata) =>
  route.breadcrumb === 'root'
    ? []
    : [
        { label: 'BHMS', href: '/app' },
        { label: route.label, href: route.href },
      ];
