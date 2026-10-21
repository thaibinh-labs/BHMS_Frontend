import * as React from 'react';

import type { Property, PropertyAccess } from './api-contracts';
import type { ApiError } from './api-error';
import type { CurrentActor } from './session/session-contract';

export type PropertySelection =
  | { kind: 'all' }
  | { kind: 'property'; propertyId: string }
  | { kind: 'none' }
  | { kind: 'invalid' };
export type AuthorityRevalidationOptions = {
  /** Editor-owned failures must not replace a mounted draft with context error UI. */
  errorScope?: 'context' | 'caller';
};
export type PropertyContextValue = {
  selection: PropertySelection;
  status: 'loading' | 'ready' | 'empty' | 'error';
  property: Property | null;
  access: PropertyAccess | null;
  error: ApiError | null;
  can: (capability: string) => boolean;
  switchTo: (propertyId: string | null) => void;
  revalidateAuthority: (options?: AuthorityRevalidationOptions) => Promise<{
    actor: CurrentActor;
    access: PropertyAccess | null;
  }>;
  revalidate: () => Promise<PropertyAccess | null>;
  contextSearch: string;
  /** Navigation may restore a remembered Property while a global page is open. */
  navigationSearch?: string;
  isValidating: boolean;
};
export const PropertyContext = React.createContext<PropertyContextValue | null>(
  null,
);
export const useOptionalPropertyContext = () =>
  React.useContext(PropertyContext);
export const usePropertyContext = () => {
  const context = useOptionalPropertyContext();
  if (!context) throw new Error('Property context is required.');
  return context;
};
