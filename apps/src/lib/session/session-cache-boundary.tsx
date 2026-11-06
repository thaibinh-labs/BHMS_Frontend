import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { actorQueryIdentity, actorRefreshPolicy } from '../query-keys';

import { useSession } from './session-provider';

/** Clear server data as soon as identity or its authorization revision changes. */
export const SessionCacheBoundary = () => {
  const { actor } = useSession();

  const client = useQueryClient();

  const actorId = actor?.id;
  const revision = actor?.accessVersion;
  const currentActorId = actor?.id;

  const previous = useRef(
    actor ? { actorId: actor.id, revision: actor.accessVersion } : null,
  );

  useEffect(() => {
    const identity = actorId && revision ? { actorId, revision } : null;
    if (
      previous.current?.actorId === identity?.actorId &&
      previous.current?.revision === identity?.revision
    )
      return;
    const oldIdentity = previous.current;
    previous.current = identity;

    if (oldIdentity) {
      const { actorId, revision } = oldIdentity;
      const actorReplaced = currentActorId !== actorId;
      const filters = {
        predicate: (query: { queryKey: readonly unknown[] }) =>
          actorRefreshPolicy({ id: actorId, accessVersion: revision })(query) &&
          (actorReplaced || actorQueryIdentity(query)?.revision === revision),
      };
      void client
        .cancelQueries(filters)
        .then(() => client.removeQueries(filters));
    }
  }, [client, actorId, revision, currentActorId]);

  return null;
};
