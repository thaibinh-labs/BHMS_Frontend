import { Outlet } from 'react-router';

import { RouteErrorFallback } from '@/components/errors/main';
import { DashboardLayout } from '@/components/layouts';

export const ErrorBoundary = RouteErrorFallback;

const AppRoot = () => (
  <DashboardLayout>
    <Outlet />
  </DashboardLayout>
);

export default AppRoot;
