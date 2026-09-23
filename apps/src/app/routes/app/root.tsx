import { Outlet } from 'react-router';

import { DashboardLayout } from '@/components/layouts';

export const ErrorBoundary = () => (
  <div className="p-6" role="alert">
    Không thể tải khu vực vận hành BHMS.
  </div>
);

const AppRoot = () => (
  <DashboardLayout>
    <Outlet />
  </DashboardLayout>
);

export default AppRoot;
