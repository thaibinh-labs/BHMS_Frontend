import { api } from '@/lib/api-client';
import { uuidSchema } from '@/lib/api-contracts';
import { apiRoutes } from '@/lib/api-routes';
import { sendCreate } from '@/lib/idempotency';

import {
  draftsRequestSchema,
  draftsResponseSchema,
  invoicePageSchema,
  invoiceSearchSchema,
  parseInvoiceResponse,
  type DraftsRequest,
  type InvoiceSearchInput,
} from './invoice-contracts';

const propertyOf = (propertyId: string) => uuidSchema.parse(propertyId);

export const invoicesApi = {
  /** POST keeps the recipient name out of URLs and access logs. */
  search: async (
    propertyId: string,
    input: InvoiceSearchInput,
    signal?: AbortSignal,
  ) =>
    parseInvoiceResponse(
      invoicePageSchema,
      await api.post<unknown>(
        apiRoutes.invoices.search(propertyOf(propertyId)),
        invoiceSearchSchema.parse(input),
        { signal, lossless: true },
      ),
    ),
  /** One result per Contract. The same body after an unknown outcome resends the same key. */
  generateDrafts: async (propertyId: string, input: DraftsRequest) =>
    parseInvoiceResponse(
      draftsResponseSchema,
      await sendCreate(
        apiRoutes.invoices.drafts(propertyOf(propertyId)),
        draftsRequestSchema.parse(input),
        { lossless: true },
      ),
    ),
};
