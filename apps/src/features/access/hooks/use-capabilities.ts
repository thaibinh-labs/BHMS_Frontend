import { useQuery } from '@tanstack/react-query';

import { accessKeys } from '@/features/access/api/access-keys';

import { accessApi } from '../api/access';
import { localCapabilityMetadata } from '../lib/access-policy';

import { useAccessScope } from './use-access-scope';

export const useCapabilities = () => {
  const { actor } = useAccessScope();

  const canCatalog = Boolean(
    actor?.hasGlobalPropertyAccess &&
      actor.globalCapabilities.includes('access.roles.manage'),
  );

  const query = useQuery({
    queryKey: accessKeys.capabilities(actor),
    queryFn: ({ signal }) => accessApi.capabilities(signal),
    enabled: canCatalog,
  });

  return {
    ...query,
    metadata: canCatalog ? query.data ?? [] : localCapabilityMetadata,
    canCatalog,
  };
};
