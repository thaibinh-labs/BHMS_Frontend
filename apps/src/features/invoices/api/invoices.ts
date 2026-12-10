import { api } from '@/lib/api-client';
import { uuidSchema } from '@/lib/api-contracts';
import { apiRoutes } from '@/lib/api-routes';
import { sendCreate } from '@/lib/idempotency';

import {
  adjustFormSchema,
  adjustInvoiceSchema,
  cancelIssuedSchema,
  draftCancelSchema,
  draftSaveSchema,
  draftsRequestSchema,
  invoiceChangedSchema,
  invoiceSchema,
  versionOnlySchema,
  draftsResponseSchema,
  invoicePageSchema,
  invoiceSearchSchema,
  parseInvoiceResponse,
  settlementRequestSchema,
  settlementResultSchema,
  type AdjustValues,
  type DraftCancelInput,
  type DraftSaveInput,
  type DraftsRequest,
  type InvoiceSearchInput,
} from './invoice-contracts';

const propertyOf = (propertyId: string) => uuidSchema.parse(propertyId);
const idOf = (id: string) => uuidSchema.parse(id);

const parseChanged = (response: unknown) =>
  parseInvoiceResponse(invoiceChangedSchema, response);

/** A write on one invoice. The `version` in the body makes a repeat a stale conflict. */
const post = async (path: string, body: unknown) =>
  parseChanged(await api.post<unknown>(path, body, { lossless: true }));
const put = async (path: string, body: unknown) =>
  parseChanged(await api.put<unknown>(path, body, { lossless: true }));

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
  /** The move-out settlement invoice of an ended Contract, as a draft. */
  settle: async (propertyId: string, contractId: string) =>
    parseInvoiceResponse(
      settlementResultSchema,
      await sendCreate(
        apiRoutes.invoices.settlement(propertyOf(propertyId)),
        settlementRequestSchema.parse({ contractId }),
        { lossless: true },
      ),
    ),
  detail: async (propertyId: string, id: string, signal?: AbortSignal) =>
    parseInvoiceResponse(
      invoiceSchema,
      await api.get<unknown>(
        apiRoutes.invoices.detail(propertyOf(propertyId), idOf(id)),
        { signal, lossless: true },
      ),
    ),
  /** A full replace of the draft's due date, note and manual lines. */
  saveDraft: (propertyId: string, id: string, input: DraftSaveInput) =>
    put(
      apiRoutes.invoices.detail(propertyOf(propertyId), idOf(id)),
      draftSaveSchema.parse(input),
    ),
  issue: (propertyId: string, id: string, version: number) =>
    post(
      apiRoutes.invoices.issue(propertyOf(propertyId), idOf(id)),
      versionOnlySchema.parse({ version }),
    ),
  cancelDraft: (propertyId: string, id: string, input: DraftCancelInput) =>
    post(
      apiRoutes.invoices.cancel(propertyOf(propertyId), idOf(id)),
      draftCancelSchema.parse(input),
    ),
  /** The direction typed in the dialog becomes the sign of the amount. */
  adjust: (propertyId: string, id: string, input: AdjustValues) => {
    const { direction, amount, ...rest } = adjustFormSchema.parse(input);

    return post(
      apiRoutes.invoices.adjustments(propertyOf(propertyId), idOf(id)),
      adjustInvoiceSchema.parse({
        ...rest,
        amount: direction === 'decrease' ? -amount : amount,
      }),
    );
  },
  cancelIssued: (propertyId: string, id: string, input: DraftCancelInput) =>
    post(
      apiRoutes.invoices.cancelIssued(propertyOf(propertyId), idOf(id)),
      cancelIssuedSchema.parse(input),
    ),
};
