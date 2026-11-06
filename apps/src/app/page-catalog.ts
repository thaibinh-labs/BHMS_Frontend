import type { PagePattern, PageWidth } from '@/components/layouts/page-types';

import { getAppRoute, type AppRouteMetadata } from './route-catalog';

export type { PagePattern, PageWidth } from '@/components/layouts/page-types';

/** Target contract only: registration does not certify a migrated PageShell. */
export type PageContract =
  | {
      shell: 'app' | 'auth' | 'recovery';
      pattern: PagePattern;
      title: string;
      width: PageWidth;
    }
  | {
      shell: 'none';
      exemption: 'redirect';
    };

export type AppPageRegistration = {
  routeId: AppRouteMetadata['id'];
  path: string;
  page: Extract<PageContract, { shell: 'app' | 'auth' | 'recovery' }> & {
    shell: 'app';
  };
};

/** Module paths and default titles are owned by route-catalog. */
const basePage = (
  routeId: AppRouteMetadata['id'],
  pattern: PagePattern,
  width: PageWidth,
): AppPageRegistration => {
  const route = getAppRoute(routeId);

  return {
    routeId,
    path: route.path,
    page: { shell: 'app', pattern, title: route.label, width },
  };
};

/** Child segments and task titles are explicit; the module prefix has one owner. */
const childPage = (
  routeId: AppRouteMetadata['id'],
  childPath: string,
  presentation: Omit<AppPageRegistration['page'], 'shell'>,
): AppPageRegistration => ({
  routeId,
  path: [getAppRoute(routeId).path, childPath].filter(Boolean).join('/'),
  page: { shell: 'app', ...presentation },
});

/** One registration per terminal app route; migration IDs live only in documentation. */
export const appPageCatalog = [
  basePage('dashboard', 'state', 'fluid'),
  basePage('property-room', 'list', 'fluid'),
  childPage('property-room', 'new', {
    pattern: 'form',
    title: 'Tạo khu trọ',
    width: 'narrow',
  }),
  childPage('property-room', ':propertyId', {
    pattern: 'detail',
    title: 'Chi tiết khu trọ',
    width: 'wide',
  }),
  childPage('property-room', ':propertyId/rooms', {
    pattern: 'list',
    title: 'Phòng',
    width: 'fluid',
  }),
  childPage('property-room', ':propertyId/rooms/new', {
    pattern: 'form',
    title: 'Tạo phòng',
    width: 'narrow',
  }),
  childPage('property-room', ':propertyId/rooms/:roomId', {
    pattern: 'detail',
    title: 'Chi tiết phòng',
    width: 'wide',
  }),
  childPage('property-room', ':propertyId/buildings/new', {
    pattern: 'form',
    title: 'Tạo tòa nhà',
    width: 'narrow',
  }),
  childPage('property-room', ':propertyId/buildings/:buildingId', {
    pattern: 'detail',
    title: 'Chi tiết tòa nhà',
    width: 'wide',
  }),
  childPage('property-room', ':propertyId/buildings/:buildingId/floors/new', {
    pattern: 'form',
    title: 'Tạo tầng',
    width: 'narrow',
  }),
  childPage(
    'property-room',
    ':propertyId/buildings/:buildingId/floors/:floorId',
    { pattern: 'detail', title: 'Chi tiết tầng', width: 'wide' },
  ),
  basePage('tenant-occupancy', 'state', 'fluid'),
  basePage('contract-deposit', 'state', 'fluid'),
  basePage('meter-service', 'state', 'fluid'),
  basePage('invoice-payment-debt', 'state', 'fluid'),
  basePage('users', 'list', 'fluid'),
  childPage('users', 'new', {
    pattern: 'wizard',
    title: 'Tạo người dùng',
    width: 'narrow',
  }),
  childPage('users', ':userId', {
    pattern: 'detail',
    title: 'Chi tiết người dùng',
    width: 'wide',
  }),
  basePage('access', 'list', 'fluid'),
  childPage('access', 'users/:userId', {
    pattern: 'form',
    title: 'Phân quyền người dùng',
    width: 'wide',
  }),
  childPage('access', 'members/:userId', {
    pattern: 'form',
    title: 'Phân quyền thành viên',
    width: 'wide',
  }),
  // Preserve the existing roleId === 'new' create mode and route parameters.
  childPage('access', 'roles/:roleId', {
    pattern: 'form',
    title: 'Vai trò',
    width: 'wide',
  }),
  basePage('audit', 'list', 'fluid'),
  childPage('audit', ':eventId', {
    pattern: 'detail',
    title: 'Chi tiết sự kiện',
    width: 'wide',
  }),
] as const satisfies readonly AppPageRegistration[];

export const dedicatedPageContracts = {
  home: { shell: 'none', exemption: 'redirect' },
  login: {
    shell: 'auth',
    pattern: 'form',
    title: 'Đăng nhập',
    width: 'narrow',
  },
  notFound: {
    shell: 'recovery',
    pattern: 'state',
    title: 'Không tìm thấy trang',
    width: 'narrow',
  },
} as const satisfies Record<string, PageContract>;
