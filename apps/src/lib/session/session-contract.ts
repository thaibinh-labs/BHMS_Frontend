import { z } from 'zod';

import type { CapabilityKey } from '@/lib/capabilities';

export type CurrentActor = {
  id: string;
  displayName: string;
  isActive: boolean;
  hasGlobalPropertyAccess: boolean;
  globalCapabilities: readonly string[];
  accessVersion: string;
};

const currentActorSchema = z.object({
  id: z.guid(),
  displayName: z.string(),
  isActive: z.boolean(),
  hasGlobalPropertyAccess: z.boolean(),
  globalCapabilities: z.array(z.string()),
  accessVersion: z.guid(),
});

export const parseCurrentActor = (response: unknown): CurrentActor => {
  const result = currentActorSchema.safeParse(response);
  if (!result.success) throw new Error('Invalid current user response.');
  if (!result.data.isActive) throw new Error('Inactive account.');

  return result.data;
};

export type SignInInput = {
  email: string;
  password: string;
};

/**
 * A feature-facing session boundary. It intentionally contains no browser
 * token storage policy. CurrentActor contains global access only; Property
 * permissions require a separate server-derived access document.
 */
export interface SessionPort {
  restore(): Promise<CurrentActor | null>;
  /** Stores the session only while `isCurrent` still returns true. */
  signIn(input: SignInInput, isCurrent?: () => boolean): Promise<CurrentActor>;
  refresh(): Promise<CurrentActor | null>;
  signOut(): Promise<void>;
  getCurrentActor(): Promise<CurrentActor | null>;
}

export const can = (
  actor: CurrentActor | null | undefined,
  capability: CapabilityKey,
) => Boolean(actor?.isActive && actor.globalCapabilities.includes(capability));

export const canAny = (
  actor: CurrentActor | null | undefined,
  capabilities: readonly CapabilityKey[],
) => capabilities.some((capability) => can(actor, capability));
