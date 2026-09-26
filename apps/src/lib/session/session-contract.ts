export type CurrentActor = {
  id: string;
  displayName: string;
  roles: readonly string[];
  capabilities: readonly string[];
  isActive: boolean;
};

export type SignInInput = {
  email: string;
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

export const canAny = (
  actor: CurrentActor | null | undefined,
  capabilities: readonly string[],
) => capabilities.some((capability) => can(actor, capability));
