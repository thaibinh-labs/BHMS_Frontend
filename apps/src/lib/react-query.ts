import {
  DefaultOptions,
  QueryCache,
  QueryClient,
  isCancelledError,
  type Query,
} from '@tanstack/react-query';
import { isCancel } from 'axios';

import {
  notifyApiError,
  useNotifications,
} from '@/components/ui/notifications';
import { translate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';

import type { ApiError } from './api-error';
import { actorQueryIdentity } from './query-keys';

export const retryTransientRead = (failureCount: number, error: unknown) => {
  if (failureCount >= 1 || isCancel(error)) return false;
  if ((error as ApiError)?.code === 'invalid_response') return false;
  const status = (error as ApiError)?.status;

  return status === null || (typeof status === 'number' && status >= 500);
};

export const queryConfig = {
  queries: {
    refetchOnWindowFocus: false,
    retry: retryTransientRead,
    // One retry after a short pause, so a brief outage can recover.
    retryDelay: (attempt: number) => Math.min(500 * 2 ** attempt, 4000),
    staleTime: 1000 * 60,
  },
  mutations: { retry: false },
} satisfies DefaultOptions;

type FeedbackMeta = {
  feedback?: 'automatic' | 'silent';
};

declare module '@tanstack/react-query' {
  interface Register {
    queryMeta: FeedbackMeta & Record<string, unknown>;
  }
}

type QueryPredicate = (query: Pick<Query, 'queryKey'>) => boolean;

const feedbackOwners = new WeakMap<QueryClient, Set<QueryPredicate>>();

/** An unsuccessful refetch may still carry cached data; never use it to replace a draft. */
export const refetchQueryData = async <T>(
  refetch: () => Promise<{
    data: T | undefined;
    isError: boolean;
  }>,
) => {
  const result = await refetch();

  return result.isError ? undefined : result.data;
};

/** Wait for every refetch: Promise.all's early rejection loses reporting ownership. */
export const invalidateQueriesAndWait = async (
  client: QueryClient,
  predicate: QueryPredicate,
) => {
  const results = await Promise.allSettled(
    client
      .getQueryCache()
      .findAll({ predicate })
      .map((query) =>
        client.invalidateQueries(
          { queryKey: query.queryKey, exact: true },
          { throwOnError: true },
        ),
      ),
  );
  const failed = results.find(
    (result) =>
      result.status === 'rejected' &&
      !isCancelledError(result.reason) &&
      !isCancel(result.reason),
  );
  if (failed?.status === 'rejected') throw failed.reason;
};

/** Aggregate operation-owned reads into one result instead of one toast per read. */
export const withQueryFeedbackOwner = async <T>(
  client: QueryClient,
  predicate: QueryPredicate,
  run: () => Promise<T>,
): Promise<T> => {
  const owners = feedbackOwners.get(client) ?? new Set<QueryPredicate>();
  feedbackOwners.set(client, owners);
  owners.add(predicate);

  try {
    return await run();
  } finally {
    owners.delete(predicate);
  }
};

export const createAppQueryClient = (t: Translate = translate) => {
  const client: QueryClient = new QueryClient({
    defaultOptions: queryConfig,
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (
          isCancel(error) ||
          isCancelledError(error) ||
          query.meta?.feedback === 'silent' ||
          !query.isActive()
        )
          return;
        if (
          [...(feedbackOwners.get(client) ?? [])].some((owner) => owner(query))
        )
          return;
        const session = useNotifications.getState();
        const identity = actorQueryIdentity(query);
        const actorId = identity?.actorId;
        if (
          actorId &&
          session.actorId !== undefined &&
          (actorId !== session.actorId ||
            identity?.revision !== session.accessVersion)
        )
          return;
        notifyApiError(error, { actorId, resource: query.queryHash }, t);
      },
    }),
  });

  return client;
};
