import { appHref } from '@/config/paths';
import type { CapabilityKey } from '@/lib/capabilities';

/** Contract pages live under the selected Property; the Property travels in the query string. */
export const contractsHref = (
  propertyId: string,
  filters: Record<string, string> = {},
) => appHref('contracts', {}, { propertyId, ...filters });

export const contractCreateHref = (propertyId: string) =>
  appHref('contractCreate', {}, { propertyId });

export const contractDetailHref = (
  propertyId: string,
  contractId: string,
  tab?: string,
) => appHref('contract', { contractId }, { propertyId, tab });

export const depositsHref = (propertyId: string, contractId?: string) =>
  appHref('contracts', {}, { propertyId, view: 'deposits', contractId });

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
  appHref('contracts', {}, { propertyId, view: 'contracts' });
