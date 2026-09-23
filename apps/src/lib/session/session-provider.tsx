import * as React from 'react';

import { api } from '@/lib/api-client';

import { createHttpSessionPort } from './http-session-port';
import type { CurrentActor, SessionPort } from './session-contract';
import { can, hasPropertyScope } from './session-contract';

type SessionState = {
  actor: CurrentActor | null;
  status: 'loading' | 'authenticated' | 'anonymous';
  can: (capability: string) => boolean;
  hasPropertyScope: (propertyId: string) => boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = React.createContext<SessionState | null>(null);

const defaultSessionPort = createHttpSessionPort(api);

type SessionProviderProps = {
  children: React.ReactNode;
  port?: SessionPort;
};

export const SessionProvider = ({
  children,
  port = defaultSessionPort,
}: SessionProviderProps) => {
  const [actor, setActor] = React.useState<CurrentActor | null>(null);
  const [status, setStatus] = React.useState<SessionState['status']>('loading');

  const restore = React.useCallback(async () => {
    try {
      const restoredActor = await port.restore();
      setActor(restoredActor);
      setStatus(restoredActor ? 'authenticated' : 'anonymous');
    } catch {
      setActor(null);
      setStatus('anonymous');
    }
  }, [port]);

  React.useEffect(() => {
    void restore();
  }, [restore]);

  const value = React.useMemo<SessionState>(
    () => ({
      actor,
      status,
      can: (capability) => can(actor, capability),
      hasPropertyScope: (propertyId) => hasPropertyScope(actor, propertyId),
      refresh: async () => {
        const refreshedActor = await port.refresh();
        setActor(refreshedActor);
        setStatus(refreshedActor ? 'authenticated' : 'anonymous');
      },
      signOut: async () => {
        await port.signOut();
        setActor(null);
        setStatus('anonymous');
      },
    }),
    [actor, port, status],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
};

export const useSession = () => {
  const session = React.useContext(SessionContext);
  if (!session)
    throw new Error('useSession must be used within SessionProvider.');
  return session;
};
