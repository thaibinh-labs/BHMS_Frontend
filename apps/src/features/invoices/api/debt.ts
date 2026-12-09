import { api } from '@/lib/api-client';
import { uuidSchema } from '@/lib/api-contracts';
import { apiRoutes } from '@/lib/api-routes';

import {
  debtPageSchema,
  debtSearchSchema,
  debtTotalsRequestSchema,
  debtTotalsSchema,
  type DebtSearchInput,
} from './debt-contracts';
import { parseInvoiceResponse } from './invoice-contracts';

const propertyOf = (propertyId: string) => uuidSchema.parse(propertyId);

export const debtApi = {
  /** Issued invoices that still owe money, oldest due date first. */
  search: async (
    propertyId: string,
    input: DebtSearchInput,
    signal?: AbortSignal,
  ) =>
    parseInvoiceResponse(
      debtPageSchema,
      await api.post<unknown>(
        apiRoutes.debt.search(propertyOf(propertyId)),
        debtSearchSchema.parse(input),
        { signal, lossless: true },
      ),
    ),
  totals: async (
    propertyId: string,
    input: Omit<DebtSearchInput, 'page' | 'pageSize'>,
    signal?: AbortSignal,
  ) =>
    parseInvoiceResponse(
      debtTotalsSchema,
      await api.post<unknown>(
        apiRoutes.debt.totals(propertyOf(propertyId)),
        debtTotalsRequestSchema.parse(input),
        { signal, lossless: true },
      ),
    ),
};
