import * as React from 'react';

import { useNotifications } from '@/components/ui/notifications';
import { api } from '@/lib/api-client';
import type { CapabilityKey } from '@/lib/capabilities';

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
  status: 'loading' | 'authenticated' | 'anonymous' | 'unavailable';
  retryRestore: () => void;
  can: (capability: CapabilityKey) => boolean;
  canAny: (capabilities: readonly CapabilityKey[]) => boolean;
  signIn: (input: SignInInput) => Promise<CurrentActor>;
  refresh: () => Promise<void>;
  revalidateActor: () => Promise<CurrentActor | null>;
  signOut: () => Promise<void>;
  endLocalSession: (reason?: 'password-changed') => void;
  sessionEndReason: 'password-changed' | null;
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
  const [sessionEndReason, setSessionEndReason] =
    React.useState<SessionState['sessionEndReason']>(null);
  const generation = React.useRef(0);

  React.useEffect(() => {
    useNotifications
      .getState()
      .setSessionScope(actor?.id ?? null, actor?.accessVersion);
  }, [actor?.id, actor?.accessVersion]);

  const restore = React.useCallback(async () => {
    const requestGeneration = generation.current;

    try {
      const restoredActor = await port.restore();
      if (generation.current !== requestGeneration) return;
      setActor(restoredActor);
      setStatus(restoredActor ? 'authenticated' : 'anonymous');
    } catch {
      if (generation.current !== requestGeneration) return;
      setActor(null);
      // The port clears tokens it knows are invalid, so remaining tokens mean a transient failure.
      setStatus(tokenStore.read() ? 'unavailable' : 'anonymous');
    }
  }, [port]);

  React.useEffect(() => {
    void restore();
  }, [restore]);

  React.useEffect(() => {
    if (port !== defaultSessionPort) return undefined;

    return tokenStore.subscribe(() => {
      if (!tokenStore.read()) {
        generation.current += 1;
        setActor(null);
        setStatus('anonymous');
      }
    });
  }, [port]);

  const value = React.useMemo<SessionState>(
    () => ({
      actor,
      status,
      sessionEndReason,
      retryRestore: () => {
        setStatus('loading');
        void restore();
      },
      can: (capability) => can(actor, capability),
      canAny: (capabilities) => canAny(actor, capabilities),
      endLocalSession: (reason) => {
        generation.current += 1;
        setSessionEndReason(reason ?? null);
        tokenStore.clear();
        setActor(null);
        setStatus('anonymous');
      },
      signIn: async (input) => {
        setSessionEndReason(null);
        const requestGeneration = ++generation.current;

        try {
          const signedInActor = await port.signIn(
            input,
            () => generation.current === requestGeneration,
          );
          if (generation.current !== requestGeneration)
            throw new Error('Session changed.');
          setActor(signedInActor);
          setStatus('authenticated');

          return signedInActor;
        } catch (error) {
          if (generation.current === requestGeneration) {
            setActor(null);
            setStatus('anonymous');
          }

          throw error;
        }
      },
      refresh: async () => {
        const requestGeneration = generation.current;

        try {
          const refreshedActor = await port.refresh();
          if (generation.current !== requestGeneration) return;
          setActor(refreshedActor);
          setStatus(refreshedActor ? 'authenticated' : 'anonymous');
        } catch (error) {
          if (generation.current !== requestGeneration) throw error;

          if (!tokenStore.read()) {
            setActor(null);
            setStatus('anonymous');
          }

          throw error;
        }
      },
      revalidateActor: async () => {
        const requestGeneration = generation.current;

        try {
          const current = await port.getCurrentActor();
          if (generation.current !== requestGeneration) return null;
          setActor(current);
          setStatus(current ? 'authenticated' : 'anonymous');

          return current;
        } catch (error) {
          if (
            generation.current === requestGeneration &&
            (error as { status?: number }).status === 401
          ) {
            setActor(null);
            setStatus('anonymous');
          }

          throw error;
        }
      },
      signOut: async () => {
        setSessionEndReason(null);
        generation.current += 1;

        try {
          await port.signOut();
        } finally {
          setActor(null);
          setStatus('anonymous');
        }
      },
    }),
    [actor, port, restore, status, sessionEndReason],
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
