// Read-only collaboration surface for Invoices. Commands remain Contract-owned.
import { contractsApi } from './api/contracts';

export type { ContractSummary } from './api/contract-contracts';

export const searchContracts = contractsApi.search;
