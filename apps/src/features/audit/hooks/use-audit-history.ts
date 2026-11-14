import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import * as React from 'react';

import {
  auditLocationFilters,
  type AuditLocation,
} from '@/config/audit-navigation';
import { auditKeys } from '@/features/audit/api/audit-keys';
import type { ApiError } from '@/lib/api-error';
import { auditFieldErrors } from '@/lib/audit-search';
import { retryTransientRead } from '@/lib/react-query';
import { useSession } from '@/lib/session/session-provider';

import { auditApi } from '../api/audit';

export const auditReadPolicy = {
  staleTime: Infinity,
  gcTime: 0,
  refetchOnMount: false,
  refetchOnReconnect: false,
  refetchOnWindowFocus: false,
  retry: retryTransientRead,
  meta: { feedback: 'silent' as const },
};

export const auditAuthorityError = (error: unknown) =>
  [401, 403, 404].includes((error as ApiError | null)?.status ?? 0);

export const useAuditHistory = (location: AuditLocation, enabled = true) => {
  const { actor } = useSession();

  const instance = React.useId();
  const [generation, setGeneration] = React.useState(0);

  const search = JSON.stringify([
    location.propertyId,
    location.range,
    location.filters,
  ]);

  const request = React.useMemo(() => {
    const [propertyId, range, filters] = JSON.parse(search);

    return {
      input: auditLocationFilters({ propertyId, range, filters }),
      generation,
    };
  }, [search, generation]);

  const input = request.input;
  const run = `${instance}:${request.generation}:${search}`;

  const [view, setView] = React.useState({ run, index: 0 });

  const index = view.run === run ? view.index : 0;

  const query = useInfiniteQuery({
    ...auditReadPolicy,
    enabled,
    queryKey: auditKeys.events(actor, location.propertyId, input, run),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      auditApi.list(pageParam ? { cursor: pageParam } : input, {
        signal,
        propertyId: location.propertyId,
      }),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
  const metadata = useQuery({
    ...auditReadPolicy,
    queryKey: auditKeys.filterOptions(actor, location.propertyId),
    queryFn: ({ signal }) => auditApi.filterOptions(signal),
  });

  const error = query.error as ApiError | null;
  const denied = auditAuthorityError(error)
    ? error
    : auditAuthorityError(metadata.error)
      ? (metadata.error as ApiError)
      : null;
  const invalidResponse = error?.code === 'invalid_response';
  const page =
    !denied && !invalidResponse ? query.data?.pages[index] : undefined;
  const cursorFailed =
    error?.status === 400 && Boolean(auditFieldErrors(error).cursor);

  const restart = () => {
    setGeneration((value) => value + 1);
    setView({ run: '', index: 0 });
  };

  const next = async () => {
    if (query.isFetching || cursorFailed) return;

    if (query.data?.pages[index + 1]) {
      setView({ run, index: index + 1 });

      return;
    }

    const result = await query.fetchNextPage({ cancelRefetch: false });
    if (!result.isError && result.data?.pages[index + 1])
      setView({ run, index: index + 1 });
  };

  return {
    query,
    metadata,
    page,
    error,
    denied,
    cursorFailed,
    index,
    restart,
    next,
    previous: () => setView({ run, index: Math.max(0, index - 1) }),
    canNext: Boolean(query.data?.pages[index + 1] || page?.hasMore),
  };
};
