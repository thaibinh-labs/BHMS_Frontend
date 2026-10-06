import * as React from 'react';

import { api } from '@/lib/api-client';

import { createHttpSessionPort } from './http-session-port';
import type {
  CurrentActor,
  SessionPort,
  SignInInput,
} from './session-contract';
import { can, canAny } from './session-contract';
import { tokenStore } from './token-store';

type SessionState = {
  actor: CurrentActor | null;
  status: 'loading' | 'authenticated' | 'anonymous';
  can: (capability: string) => boolean;
  canAny: (capabilities: readonly string[]) => boolean;
  signIn: (input: SignInInput) => Promise<CurrentActor>;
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

  React.useEffect(() => {
    if (port !== defaultSessionPort) return undefined;
    return tokenStore.subscribe(() => {
      if (!tokenStore.read()) {
        setActor(null);
        setStatus('anonymous');
      }
    });
  }, [port]);

  const value = React.useMemo<SessionState>(
    () => ({
      actor,
      status,
      can: (capability) => can(actor, capability),
      canAny: (capabilities) => canAny(actor, capabilities),
      signIn: async (input) => {
        try {
          const signedInActor = await port.signIn(input);
          setActor(signedInActor);
          setStatus('authenticated');
          return signedInActor;
        } catch (error) {
          setActor(null);
          setStatus('anonymous');
          throw error;
        }
      },
      refresh: async () => {
        try {
          const refreshedActor = await port.refresh();
          setActor(refreshedActor);
          setStatus(refreshedActor ? 'authenticated' : 'anonymous');
        } catch (error) {
          setActor(null);
          setStatus('anonymous');
          throw error;
        }
      },
      signOut: async () => {
        try {
          await port.signOut();
        } finally {
          setActor(null);
          setStatus('anonymous');
        }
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
