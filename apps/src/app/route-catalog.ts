import {
  Building2,
  FileText,
  Gauge,
  LayoutDashboard,
  ReceiptText,
  ShieldCheck,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';

export type ModuleGroup =
  | 'MG-01'
  | 'MG-02'
  | 'MG-03'
  | 'MG-04'
  | 'MG-05'
  | 'MG-06'
  | 'MG-07';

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
    | 'user-permission-audit';
  path: string;
  href: string;
  label: string;
  moduleGroup: ModuleGroup;
  navigationSection: NavigationSection;
  icon: LucideIcon;
  breadcrumb: 'root' | 'include';
  requiredCapabilities: readonly string[];
  propertyScope: PropertyScopeRequirement;
  availability: RouteAvailability;
};

export const appRouteCatalog: readonly AppRouteMetadata[] = [
  {
    id: 'dashboard',
    path: '',
    href: '/app',
    label: 'Tổng quan và báo cáo',
    moduleGroup: 'MG-07',
    navigationSection: 'reports',
    icon: LayoutDashboard,
    breadcrumb: 'root',
    requiredCapabilities: ['report.operational.read'],
    propertyScope: 'optional',
    availability: 'unavailable',
  },
  {
    id: 'property-room',
    path: 'properties',
    href: '/app/properties',
    label: 'Khu trọ và phòng',
    moduleGroup: 'MG-01',
    navigationSection: 'operations',
    icon: Building2,
    breadcrumb: 'include',
    requiredCapabilities: ['property.read'],
    propertyScope: 'optional',
    availability: 'unavailable',
  },
  {
    id: 'tenant-occupancy',
    path: 'tenants',
    href: '/app/tenants',
    label: 'Người thuê và lưu trú',
    moduleGroup: 'MG-02',
    navigationSection: 'operations',
    icon: UsersRound,
    breadcrumb: 'include',
    requiredCapabilities: ['tenant.read'],
    propertyScope: 'required',
    availability: 'unavailable',
  },
  {
    id: 'contract-deposit',
    path: 'contracts',
    href: '/app/contracts',
    label: 'Hợp đồng và tiền cọc',
    moduleGroup: 'MG-03',
    navigationSection: 'operations',
    icon: FileText,
    breadcrumb: 'include',
    requiredCapabilities: ['contract.read'],
    propertyScope: 'required',
    availability: 'unavailable',
  },
  {
    id: 'meter-service',
    path: 'meters',
    href: '/app/meters',
    label: 'Điện nước và dịch vụ',
    moduleGroup: 'MG-04',
    navigationSection: 'operations',
    icon: Gauge,
    breadcrumb: 'include',
    requiredCapabilities: ['property.read'],
    propertyScope: 'required',
    availability: 'unavailable',
  },
  {
    id: 'invoice-payment-debt',
    path: 'invoices',
    href: '/app/invoices',
    label: 'Hóa đơn, thanh toán và công nợ',
    moduleGroup: 'MG-05',
    navigationSection: 'operations',
    icon: ReceiptText,
    breadcrumb: 'include',
    requiredCapabilities: ['invoice.read'],
    propertyScope: 'required',
    availability: 'unavailable',
  },
  {
    id: 'user-permission-audit',
    path: 'access',
    href: '/app/access',
    label: 'Người dùng, quyền và nhật ký',
    moduleGroup: 'MG-06',
    navigationSection: 'administration',
    icon: ShieldCheck,
    breadcrumb: 'include',
    requiredCapabilities: [
      'access.users.manage',
      'access.roles.manage',
      'audit.read',
    ],
    propertyScope: 'none',
    availability: 'unavailable',
  },
] as const;

export const getAppRoute = (id: AppRouteMetadata['id']) => {
  const route = appRouteCatalog.find((candidate) => candidate.id === id);
  if (!route) throw new Error(`Unknown application route: ${id}`);
  return route;
};

export const getNavigationItems = (surface: 'sidebar' | 'mobile') =>
  appRouteCatalog.map((route) => ({ ...route, surface }));

export const getBreadcrumbs = (route: AppRouteMetadata) =>
  route.breadcrumb === 'root'
    ? [{ label: 'BHMS', href: route.href }]
    : [
        { label: 'BHMS', href: '/app' },
        { label: route.label, href: route.href },
      ];
