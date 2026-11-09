import * as React from 'react';

import type { CapabilityKey } from '@/lib/capabilities';

import type { ApiError } from './api-error';
import type { CurrentActor } from './session/session-contract';

/** Stable application projection; API response schemas remain feature-owned. */
export type PropertyContextProperty = {
  id: string;
  code: string;
  name: string;
  address: string | null;
  description: string | null;
  status: 'active' | 'inactive';
  version: number;
};
export type PropertyContextAccess = {
  propertyId: string;
  roleId: string | null;
  roleName: string | null;
  roleCapabilities: string[];
  extraCapabilities: string[];
  effectiveCapabilities: string[];
  accessVersion: string;
  hasGlobalAccess: boolean;
};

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
  property: PropertyContextProperty | null;
  access: PropertyContextAccess | null;
  error: ApiError | null;
  can: (capability: CapabilityKey) => boolean;
  switchTo: (propertyId: string | null) => void;
  revalidateAuthority: (options?: AuthorityRevalidationOptions) => Promise<{
    actor: CurrentActor;
    access: PropertyContextAccess | null;
  }>;
  revalidate: () => Promise<PropertyContextAccess | null>;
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

const rememberedPropertyPrefix = 'bhms.property.';

/** sessionStorage key for the Property an actor last opened. */
export const rememberedPropertyKey = (actorId: string) =>
  `${rememberedPropertyPrefix}${actorId}`;

/** Forgets every remembered Property, so the next account in this tab starts clean. */
export const clearRememberedProperties = () => {
  try {
    Object.keys(sessionStorage)
      .filter((key) => key.startsWith(rememberedPropertyPrefix))
      .forEach((key) => sessionStorage.removeItem(key));
  } catch {
    /* Storage is optional. */
  }
};
