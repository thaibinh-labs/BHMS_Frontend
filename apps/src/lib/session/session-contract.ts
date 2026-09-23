export type BhmsRole = 'Owner' | 'Manager' | 'Cashier';

export type CurrentActor = {
  id: string;
  displayName: string;
  role: BhmsRole;
  capabilities: readonly string[];
  assignedPropertyIds: readonly string[];
  isActive: boolean;
  fieldVisibilityPermissions: readonly string[];
};

export type SignInInput = {
  username: string;
  password: string;
};

/**
 * A feature-facing session boundary. It intentionally contains no browser
 * token storage policy; the eventual backend contract owns that decision.
 */
export interface SessionPort {
  restore(): Promise<CurrentActor | null>;
  signIn(input: SignInInput): Promise<CurrentActor>;
  refresh(): Promise<CurrentActor | null>;
  signOut(): Promise<void>;
  getCurrentActor(): Promise<CurrentActor | null>;
}

export const can = (
  actor: CurrentActor | null | undefined,
  capability: string,
) => Boolean(actor?.isActive && actor.capabilities.includes(capability));

export const hasPropertyScope = (
  actor: CurrentActor | null | undefined,
  propertyId: string,
) => Boolean(actor?.isActive && actor.assignedPropertyIds.includes(propertyId));
