import { Outlet } from 'react-router';

import { PropertyContextProvider } from '@/app/property-context-provider';
import { PropertySwitcher } from '@/app/property-switcher';
import { RouteErrorFallback } from '@/components/errors/main';
import { AppShell } from '@/components/layouts';
import { UnsavedChangesProvider } from '@/lib/unsaved-changes';

export const ErrorBoundary = RouteErrorFallback;

const AppRoot = () => (
  <UnsavedChangesProvider>
    <PropertyContextProvider>
      <AppShell propertySwitcher={<PropertySwitcher />}>
        <Outlet />
      </AppShell>
    </PropertyContextProvider>
  </UnsavedChangesProvider>
);

export default AppRoot;
