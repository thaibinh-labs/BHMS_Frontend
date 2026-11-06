import type { CurrentActor, SessionPort } from './session-contract';

/** Mock-only adapter. It deliberately keeps fixture identity in memory. */
export const createFixtureSessionPort = (actor: CurrentActor): SessionPort => {
  let currentActor: CurrentActor | null = actor;

  const requireActor = () => {
    if (!currentActor) throw new Error('No fixture actor is signed in.');

    return currentActor;
  };

  return {
    restore: async () => currentActor,
    getCurrentActor: async () => currentActor,
    signIn: async () => {
      currentActor = actor;

      return requireActor();
    },
    refresh: async () => currentActor,
    signOut: async () => {
      currentActor = null;
    },
  };
};
