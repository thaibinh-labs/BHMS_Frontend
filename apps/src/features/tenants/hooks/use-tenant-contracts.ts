import { useQuery } from '@tanstack/react-query';

import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { tenantKeys } from '../api/tenant-keys';
import { tenantsApi } from '../api/tenants';

/**
 * Both reads need `tenant.read` and `contract.read`; without the second nothing is
 * requested and the tabs are not offered. The detail and the tabs share one query each,
 * so the counts, the header line and the lists never disagree.
 */
export const useTenantContracts = (propertyId: string, tenantId: string) => {
  const { actor } = useSession();
  const context = usePropertyContext();
  const enabled = context.can('tenant.read') && context.can('contract.read');

  const roles = useQuery({
    queryKey: tenantKeys.contractRoles(actor, propertyId, tenantId),
    queryFn: ({ signal }) =>
      tenantsApi.contractRoles(propertyId, tenantId, signal),
    enabled,
  });
  const stays = useQuery({
    queryKey: tenantKeys.occupancies(actor, propertyId, tenantId),
    queryFn: ({ signal }) =>
      tenantsApi.occupancies(propertyId, tenantId, signal),
    enabled,
  });

  return { enabled, roles, stays };
};
