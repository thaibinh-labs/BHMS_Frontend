// Read-only collaboration surface for Invoices. Commands remain Billing-owned.
import { periodsApi } from './api/periods';

export type { Period } from './api/period-contracts';

export const listPeriods = periodsApi.list;
