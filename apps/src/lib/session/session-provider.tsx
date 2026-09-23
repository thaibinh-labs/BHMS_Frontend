import * as React from 'react';

type SessionProviderProps = {
  children: React.ReactNode;
};

/**
 * Application composition seam for Foundation A3. It deliberately owns no
 * actor, token, or persistence policy until the backend session contract is
 * available.
 */
export const SessionProvider = ({ children }: SessionProviderProps) => (
  <>{children}</>
);
