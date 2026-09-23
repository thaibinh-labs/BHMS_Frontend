import { Outlet } from 'react-router';

import { RouteErrorFallback } from '@/components/errors/main';
import { AppShell } from '@/components/layouts';

export const ErrorBoundary = RouteErrorFallback;

const AppRoot = () => (
  <AppShell>
    <Outlet />
  </AppShell>
);

export default AppRoot;
