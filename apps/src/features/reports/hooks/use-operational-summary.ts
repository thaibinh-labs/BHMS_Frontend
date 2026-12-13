import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { useSession } from '@/lib/session/session-provider';

import { reportsApi } from '../api/reports';
import { reportKeys } from '../api/reports-keys';

/**
 * The operational summary for the selected Properties. A refetch keeps the figures on screen.
 * The region owns its error state, so the global error toast stays off.
 */
export const useOperationalSummary = (propertyIds: readonly string[]) => {
  const { actor } = useSession();

  return useQuery({
    queryKey: reportKeys.operationalSummary(actor, propertyIds.join(',')),
    queryFn: ({ signal }) =>
      reportsApi.operationalSummary(
        propertyIds.length ? { propertyIds: [...propertyIds] } : {},
        signal,
      ),
    enabled: Boolean(actor),
    placeholderData: keepPreviousData,
    meta: { feedback: 'silent' },
  });
};

export type OperationalSummaryQuery = ReturnType<typeof useOperationalSummary>;
