import * as React from 'react';
import { Outlet } from 'react-router';

import { PropertyContextProvider } from '@/app/property-context-provider';
import { PropertySwitcher } from '@/app/property-switcher';
import { AppShell } from '@/app/shell/app-shell';
import { LazyOwnPasswordDialog } from '@/app/users/lazy-own-password-dialog';
import { RouteErrorFallback } from '@/components/errors/main';
import { useSession } from '@/lib/session/session-provider';
import { UnsavedChangesProvider } from '@/lib/unsaved-changes';

export const ErrorBoundary = RouteErrorFallback;

const AppRoot = () => (
  <UnsavedChangesProvider>
    <PropertyContextProvider>
      <ConnectedShell />
    </PropertyContextProvider>
  </UnsavedChangesProvider>
);

const ConnectedShell = () => {
  const [passwordOpen, setPasswordOpen] = React.useState(false);
  const accountTriggerRef = React.useRef<HTMLButtonElement>(null);

  const { actor } = useSession();

  return (
    <AppShell
      propertySwitcher={<PropertySwitcher />}
      onChangePassword={() => setPasswordOpen(true)}
      accountTriggerRef={accountTriggerRef}
    >
      <Outlet />
      {passwordOpen && actor && (
        <LazyOwnPasswordDialog
          key={actor.id}
          close={() => setPasswordOpen(false)}
          restoreFocus={() => accountTriggerRef.current?.focus()}
        />
      )}
    </AppShell>
  );
};

export default AppRoot;
