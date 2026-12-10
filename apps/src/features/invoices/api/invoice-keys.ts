import {
  actorQueryKey,
  moduleRefreshPolicy,
  type QueryActor,
} from '@/lib/query-keys';

const own = { module: 'invoices' } as const;

/**
 * The recipient name is personal data, so it never enters a key: `recipient` is `'none'` or
 * an opaque per-submission id. `criteria` holds only the URL-owned, non-personal filters.
 */
export type InvoiceSearchKey = {
  criteria: string;
  recipient: 'none' | number;
  page: number;
};

export const invoiceKeys = {
  search: (actor: QueryActor, propertyId: string, input: InvoiceSearchKey) =>
    actorQueryKey(
      actor,
      { ...own, resource: 'invoice-search', propertyId },
      input,
    ),
  invoice: (actor: QueryActor, propertyId: string, invoiceId: string) =>
    actorQueryKey(actor, {
      ...own,
      resource: 'invoice',
      propertyId,
      invoiceId,
    }),
  /** Payment filters are not personal data, so the criteria sit in the key. */
  paymentSearch: (
    actor: QueryActor,
    propertyId: string,
    input: { criteria: string; page: number },
  ) =>
    actorQueryKey(
      actor,
      { ...own, resource: 'payment-search', propertyId },
      input,
    ),
  paymentTotals: (actor: QueryActor, propertyId: string, criteria: string) =>
    actorQueryKey(
      actor,
      { ...own, resource: 'payment-totals', propertyId },
      { criteria },
    ),
  payment: (actor: QueryActor, propertyId: string, paymentId: string) =>
    actorQueryKey(actor, {
      ...own,
      resource: 'payment',
      propertyId,
      paymentId,
    }),
  /** Debt filters; the recipient name is personal data, so only an opaque id stands for it. */
  debt: (
    actor: QueryActor,
    propertyId: string,
    input: { criteria: string; recipient: 'none' | number; page: number },
  ) => actorQueryKey(actor, { ...own, resource: 'debt', propertyId }, input),
  debtTotals: (
    actor: QueryActor,
    propertyId: string,
    input: { criteria: string; recipient: 'none' | number },
  ) =>
    actorQueryKey(
      actor,
      { ...own, resource: 'debt-totals', propertyId },
      input,
    ),
  /** One Contract's invoices, for its tab on the Contract page. */
  contractInvoices: (
    actor: QueryActor,
    propertyId: string,
    contractId: string,
    page: number,
  ) =>
    actorQueryKey(
      actor,
      { ...own, resource: 'contract-invoices', propertyId, contractId },
      { page },
    ),
  contractDebt: (actor: QueryActor, propertyId: string, contractId: string) =>
    actorQueryKey(actor, {
      ...own,
      resource: 'contract-debt',
      propertyId,
      contractId,
    }),
  /** Invoices a payment can go to: one Contract's, or the Property's. */
  owed: (actor: QueryActor, propertyId: string, contractId: string | null) =>
    actorQueryKey(
      actor,
      { ...own, resource: 'owed-invoices', propertyId },
      { contractId },
    ),
  /** The active Contracts a month's drafts can be made for. */
  draftContracts: (actor: QueryActor, propertyId: string) =>
    actorQueryKey(actor, { ...own, resource: 'draft-contracts', propertyId }),
  /** The latest billing periods, to warn when a month's arrears are not finalized yet. */
  recentPeriods: (actor: QueryActor, propertyId: string) =>
    actorQueryKey(actor, { ...own, resource: 'recent-periods', propertyId }),
};

/** Current-revision invoice, payment and Debt reads at one Property. */
export const invoiceRefreshPolicy = (actor: QueryActor, propertyId: string) =>
  moduleRefreshPolicy(actor, 'invoices', propertyId);
