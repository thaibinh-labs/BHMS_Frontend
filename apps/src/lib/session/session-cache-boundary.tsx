import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { useSession } from './session-provider';

/** Clear server data as soon as identity or its authorization revision changes. */
export const SessionCacheBoundary = () => {
  const { actor } = useSession();
  const client = useQueryClient();
  const identity = actor ? `${actor.id}:${actor.accessVersion}` : null;
  const currentActorId = actor?.id;
  const previous = useRef(identity);
  useEffect(() => {
    if (previous.current === identity) return;
    const oldIdentity = previous.current;
    previous.current = identity;
    if (oldIdentity) {
      const [actorId, revision] = oldIdentity.split(':');
      const actorReplaced = currentActorId !== actorId;
      const filters = {
        predicate: (query: { queryKey: readonly unknown[] }) =>
          query.queryKey[0] === 'actor' &&
          query.queryKey[1] === actorId &&
          (actorReplaced || query.queryKey[2] === revision),
      };
      void client
        .cancelQueries(filters)
        .then(() => client.removeQueries(filters));
    }
  }, [client, identity, currentActorId]);
  return null;
};
