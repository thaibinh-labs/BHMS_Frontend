import * as React from 'react';

import type { Property, PropertyAccess } from './api-contracts';
import type { ApiError } from './api-error';

export type PropertySelection =
  | { kind: 'all' }
  | { kind: 'property'; propertyId: string }
  | { kind: 'none' }
  | { kind: 'invalid' };
export type PropertyContextValue = {
  selection: PropertySelection;
  status: 'loading' | 'ready' | 'empty' | 'error';
  property: Property | null;
  access: PropertyAccess | null;
  error: ApiError | null;
  can: (capability: string) => boolean;
  switchTo: (propertyId: string | null) => void;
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
export const actorQueryKey = (
  actor: { id: string; accessVersion: string } | null,
  ...parts: unknown[]
) =>
  [
    'actor',
    actor?.id ?? 'anonymous',
    actor?.accessVersion ?? 'none',
    ...parts,
  ] as const;
