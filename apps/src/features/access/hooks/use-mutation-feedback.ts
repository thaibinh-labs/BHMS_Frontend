import { useQueryClient } from '@tanstack/react-query';

import { useOperationFeedback } from '@/lib/operation-feedback';
import { actorRefreshPolicy } from '@/lib/query-keys';
import {
  invalidateQueriesAndWait,
  withQueryFeedbackOwner,
} from '@/lib/react-query';

import { useAccessScope } from './use-access-scope';

export const useMutationFeedback = (
  resource: string,
  skipRead?: (queryKey: readonly unknown[]) => boolean,
) => {
  const { actor, context } = useAccessScope();

  const client = useQueryClient();

  return useOperationFeedback({
    actorId: actor?.id,
    resource: `access:${context.contextSearch}:${resource}`,
    refresh: () =>
      withQueryFeedbackOwner(client, actorRefreshPolicy(actor), async () => {
        // Revalidate even when another read fails; never retain stale authority.
        const results = await Promise.allSettled([
          invalidateQueriesAndWait(
            client,
            (query) =>
              actorRefreshPolicy(actor)(query) && !skipRead?.(query.queryKey),
          ),
          context.revalidate(),
        ]);
        const failed = results.find((result) => result.status === 'rejected');
        if (failed?.status === 'rejected') throw failed.reason;
      }),
  });
};
