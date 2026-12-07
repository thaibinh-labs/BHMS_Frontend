import { apiRoutes as routes } from '@/lib/api-routes';
import { describeOpenApiContract } from '@/testing/openapi-contract';

import {
  draftCancelSchema,
  draftSaveSchema,
  draftsRequestSchema,
  invoiceChangedSchema,
  invoiceSchema,
  versionOnlySchema,
  draftsResponseSchema,
  invoicePageSchema,
  invoiceSearchSchema,
} from './invoice-contracts';
import {
  debtPageSchema,
  debtSearchSchema,
  paymentAllocateSchema,
  paymentChangedSchema,
  paymentPageSchema,
  paymentRecordSchema,
  paymentSchema,
  paymentSearchSchema,
  paymentTotalsRequestSchema,
  paymentTotalsSchema,
} from './payment-contracts';

const property = '{propertyId}',
  invoice = '{invoiceId}',
  payment = '{paymentId}';

describeOpenApiContract('invoices', {
  operations: [
    ['post', routes.invoices.drafts(property), '200'],
    ['post', routes.invoices.settlement(property), '200'],
    ['post', routes.invoices.search(property), '200'],
    ['get', routes.invoices.detail(property, invoice), '200'],
    ['put', routes.invoices.detail(property, invoice), '200'],
    ['post', routes.invoices.issue(property, invoice), '200'],
    ['post', routes.invoices.cancel(property, invoice), '200'],
    ['post', routes.invoices.adjustments(property, invoice), '200'],
    ['post', routes.invoices.cancelIssued(property, invoice), '200'],
    ['post', routes.payments.collection(property), '201'],
    ['post', routes.payments.search(property), '200'],
    ['post', routes.payments.totals(property), '200'],
    ['get', routes.payments.detail(property, payment), '200'],
    ['post', routes.payments.allocations(property, payment), '200'],
    [
      'post',
      routes.payments.reverseAllocation(property, payment, '{allocationId}'),
      '200',
    ],
    ['post', routes.payments.void(property, payment), '200'],
    ['post', routes.payments.refunds(property, payment), '200'],
    ['post', routes.debt.search(property), '200'],
    ['post', routes.debt.totals(property), '200'],
  ],
  requests: [
    ['GenerateInvoiceDraftsRequest', draftsRequestSchema],
    ['SearchInvoicesRequest', invoiceSearchSchema],
    ['SaveInvoiceDraftRequest', draftSaveSchema],
    ['ContractVersionRequest', versionOnlySchema],
    ['CancelInvoiceDraftRequest', draftCancelSchema],
    ['RecordPaymentRequest', paymentRecordSchema],
    ['AllocatePaymentRequest', paymentAllocateSchema(0)],
    ['SearchPaymentsRequest', paymentSearchSchema],
    ['PaymentTotalsRequest', paymentTotalsRequestSchema],
    ['SearchDebtRequest', debtSearchSchema],
  ],
  responses: [
    ['InvoiceDraftsResponse', draftsResponseSchema],
    ['PageResponseOfInvoiceSummaryResponse', invoicePageSchema],
    ['InvoiceResponse', invoiceSchema],
    ['InvoiceChangedResponse', invoiceChangedSchema],
    ['PageResponseOfPaymentSummaryResponse', paymentPageSchema],
    ['PaymentTotalsResponse', paymentTotalsSchema],
    ['PaymentResponse', paymentSchema],
    ['PaymentChangedResponse', paymentChangedSchema],
    ['PageResponseOfDebtRowResponse', debtPageSchema],
  ],
});
