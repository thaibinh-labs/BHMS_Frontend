import { Outlet } from 'react-router';

import { AppNavigation } from '@/app/app-navigation';
import { RouteErrorFallback } from '@/components/errors/main';
import { DashboardLayout } from '@/components/layouts';

export const ErrorBoundary = RouteErrorFallback;

const AppRoot = () => (
  <DashboardLayout
    mobileNavigation={<AppNavigation surface="mobile" />}
    sidebarNavigation={<AppNavigation surface="sidebar" />}
  >
    <Outlet />
  </DashboardLayout>
);

export default AppRoot;
