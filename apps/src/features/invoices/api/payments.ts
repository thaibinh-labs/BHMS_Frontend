import { api } from '@/lib/api-client';
import { uuidSchema } from '@/lib/api-contracts';
import { apiRoutes } from '@/lib/api-routes';
import { sendCreate } from '@/lib/idempotency';

import { parseInvoiceResponse } from './invoice-contracts';
import {
  debtPageSchema,
  debtSearchSchema,
  debtTotalsRequestSchema,
  debtTotalsSchema,
  paymentAllocateSchema,
  refundSchema,
  reverseAllocationSchema,
  voidFormSchema,
  voidPaymentSchema,
  paymentChangedSchema,
  paymentPageSchema,
  paymentRecordSchema,
  paymentSchema,
  paymentSearchSchema,
  paymentTotalsRequestSchema,
  paymentTotalsSchema,
  type DebtSearchInput,
  type PaymentRecordValues,
  type PaymentSearchInput,
  type RefundValues,
  type VoidValues,
} from './payment-contracts';

const propertyOf = (propertyId: string) => uuidSchema.parse(propertyId);
const idOf = (id: string) => uuidSchema.parse(id);

/** A write on one payment. The `version` in the body makes a repeat a stale conflict. */
const change = async (path: string, body: unknown) =>
  parseInvoiceResponse(
    paymentChangedSchema,
    await api.post<unknown>(path, body, { lossless: true }),
  );

export const paymentsApi = {
  search: async (
    propertyId: string,
    input: PaymentSearchInput,
    signal?: AbortSignal,
  ) =>
    parseInvoiceResponse(
      paymentPageSchema,
      await api.post<unknown>(
        apiRoutes.payments.search(propertyOf(propertyId)),
        paymentSearchSchema.parse(input),
        { signal, lossless: true },
      ),
    ),
  totals: async (
    propertyId: string,
    input: Omit<PaymentSearchInput, 'page' | 'pageSize'>,
    signal?: AbortSignal,
  ) =>
    parseInvoiceResponse(
      paymentTotalsSchema,
      await api.post<unknown>(
        apiRoutes.payments.totals(propertyOf(propertyId)),
        paymentTotalsRequestSchema.parse(input),
        { signal, lossless: true },
      ),
    ),
  detail: async (propertyId: string, id: string, signal?: AbortSignal) =>
    parseInvoiceResponse(
      paymentSchema,
      await api.get<unknown>(
        apiRoutes.payments.detail(propertyOf(propertyId), idOf(id)),
        { signal, lossless: true },
      ),
    ),
  /** The same body after an unknown outcome resends the same Idempotency-Key. */
  record: async (propertyId: string, input: PaymentRecordValues) =>
    parseInvoiceResponse(
      paymentChangedSchema,
      await sendCreate(
        apiRoutes.payments.collection(propertyOf(propertyId)),
        paymentRecordSchema.parse(input),
        { lossless: true },
      ),
    ),
  allocate: async (
    propertyId: string,
    id: string,
    unallocated: number,
    input: { allocations: PaymentRecordValues['allocations']; version: number },
  ) =>
    parseInvoiceResponse(
      paymentChangedSchema,
      await api.post<unknown>(
        apiRoutes.payments.allocations(propertyOf(propertyId), idOf(id)),
        paymentAllocateSchema(unallocated).parse(input),
        { lossless: true },
      ),
    ),
  /** Issued invoices that still owe money, oldest due date first. */
  debt: async (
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
  debtTotals: async (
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
  reverseAllocation: (
    propertyId: string,
    id: string,
    allocationId: string,
    input: { reason: string; version: number },
  ) =>
    change(
      apiRoutes.payments.reverseAllocation(
        propertyOf(propertyId),
        idOf(id),
        idOf(allocationId),
      ),
      reverseAllocationSchema.parse(input),
    ),
  /** Answers with the replacement's id when one is made, else the voided payment's. */
  void: (propertyId: string, id: string, input: VoidValues) => {
    const parsed = voidFormSchema.parse(input);

    return change(
      apiRoutes.payments.void(propertyOf(propertyId), idOf(id)),
      voidPaymentSchema.parse({
        reason: parsed.reason,
        version: parsed.version,
        replacement: parsed.replace ? parsed.replacement : null,
      }),
    );
  },
  refund: (
    propertyId: string,
    id: string,
    unallocated: number,
    input: RefundValues,
  ) =>
    change(
      apiRoutes.payments.refunds(propertyOf(propertyId), idOf(id)),
      refundSchema(unallocated).parse(input),
    ),
};
