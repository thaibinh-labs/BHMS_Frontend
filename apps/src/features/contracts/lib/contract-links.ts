import type { CapabilityKey } from '@/lib/capabilities';

/** Contract pages live under the selected Property; the Property travels in the query string. */
const scoped = (
  path: string,
  propertyId: string,
  extra: Record<string, string> = {},
) => `${path}?${new URLSearchParams({ propertyId, ...extra })}`;

export const contractsHref = (
  propertyId: string,
  filters: Record<string, string> = {},
) => scoped('/app/contracts', propertyId, filters);

export const contractCreateHref = (propertyId: string) =>
  scoped('/app/contracts/new', propertyId);

export const contractDetailHref = (
  propertyId: string,
  contractId: string,
  tab?: string,
) => scoped(`/app/contracts/${contractId}`, propertyId, tab ? { tab } : {});

export const depositsHref = (propertyId: string, contractId?: string) =>
  scoped(
    '/app/contracts',
    propertyId,
    contractId ? { view: 'deposits', contractId } : { view: 'deposits' },
  );

export type ContractsView = 'contracts' | 'deposits';

/** A Cashier records deposits without managing Contracts, so the module opens on the deposits. */
export const contractsView = (
  requested: string | null,
  can: (capability: CapabilityKey) => boolean,
): ContractsView =>
  requested === 'deposits'
    ? 'deposits'
    : requested === 'contracts'
      ? 'contracts'
      : can('deposit.record') && !can('contract.manage')
        ? 'deposits'
        : 'contracts';

export const contractsTabHref = (propertyId: string) =>
  scoped('/app/contracts', propertyId, { view: 'contracts' });
