import {
  DefaultOptions,
  UseMutationOptions,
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

import type { ApiError } from './api-error';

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
    retryDelay: 0,
    staleTime: 1000 * 60,
  },
  mutations: { retry: false },
} satisfies DefaultOptions;

type FeedbackMeta = { feedback?: 'automatic' | 'silent' };
declare module '@tanstack/react-query' {
  interface Register {
    queryMeta: FeedbackMeta & Record<string, unknown>;
  }
}

type QueryPredicate = (query: Pick<Query, 'queryKey'>) => boolean;
const feedbackOwners = new WeakMap<QueryClient, Set<QueryPredicate>>();

/** An unsuccessful refetch may still carry cached data; never use it to replace a draft. */
export const refetchQueryData = async <T>(
  refetch: () => Promise<{ data: T | undefined; isError: boolean }>,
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

export const createAppQueryClient = () => {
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
        const actorId =
          query.queryKey[0] === 'actor' ? String(query.queryKey[1]) : undefined;
        if (
          actorId &&
          session.actorId !== undefined &&
          (actorId !== session.actorId ||
            query.queryKey[2] !== session.accessVersion)
        )
          return;
        notifyApiError(error, { actorId, resource: query.queryHash });
      },
    }),
  });
  return client;
};

export type ApiFnReturnType<FnType extends (...args: any) => Promise<any>> =
  Awaited<ReturnType<FnType>>;

export type QueryConfig<T extends (...args: any[]) => any> = Omit<
  ReturnType<T>,
  'queryKey' | 'queryFn'
>;

export type MutationConfig<
  MutationFnType extends (...args: any) => Promise<any>,
> = UseMutationOptions<
  ApiFnReturnType<MutationFnType>,
  Error,
  Parameters<MutationFnType>[0]
>;
