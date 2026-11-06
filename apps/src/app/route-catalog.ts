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
  requiredCapabilities: readonly string[];
  propertyScope: PropertyScopeRequirement;
  availability: RouteAvailability;
  authorization: 'global' | 'contextual' | 'placeholder' | 'collection';
};

export const appRouteCatalog: readonly AppRouteMetadata[] = [
  {
    id: 'dashboard',
    path: '',
    href: '/app',
    label: 'Tổng quan và báo cáo',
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
    label: 'Khu trọ và phòng',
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
    label: 'Người thuê và lưu trú',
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
    label: 'Hợp đồng và tiền cọc',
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
    label: 'Điện nước và dịch vụ',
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
    label: 'Hóa đơn, thanh toán và công nợ',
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
    label: 'Người dùng',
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
    label: 'Phân quyền',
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
    label: 'Nhật ký',
    navigationSection: 'administration',
    icon: ScrollText,
    breadcrumb: 'include',
    requiredCapabilities: ['audit.read'],
    propertyScope: 'optional',
    availability: 'available',
    authorization: 'contextual',
  },
] as const;

export const getAppRoute = (id: AppRouteMetadata['id']) => {
  const route = appRouteCatalog.find((candidate) => candidate.id === id);
  if (!route) throw new Error(`Unknown application route: ${id}`);

  return route;
};

export const getNavigationItems = (surface: 'sidebar' | 'mobile') =>
  appRouteCatalog.map((route) => ({ ...route, surface }));

/** Viewing an unavailable placeholder does not establish Property access. */
export const canViewAppRoute = (
  actor: CurrentActor | null,
  route: AppRouteMetadata,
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
