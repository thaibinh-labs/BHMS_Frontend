import { useQuery } from '@tanstack/react-query';

import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { contractKeys } from '../api/contract-keys';
import { contractsApi } from '../api/contracts';

/**
 * The Contracts of one Room, newest first, shared by every place that shows the Room's
 * other Contracts. The search needs `contract.read`; without it nothing is requested.
 */
export const useRoomContracts = (
  propertyId: string,
  roomId: string | undefined,
  pageSize = 20,
) => {
  const { actor } = useSession();
  const context = usePropertyContext();
  const allowed = context.can('contract.read') && Boolean(roomId);

  const query = useQuery({
    queryKey: contractKeys.search(actor, propertyId, {
      criteria: `room:${roomId}`,
      holder: 'none',
      page: pageSize,
    }),
    queryFn: ({ signal }) =>
      contractsApi.search(propertyId, { roomId, pageSize }, signal),
    enabled: allowed,
  });

  return { allowed, query, items: query.data?.items ?? [] };
};
