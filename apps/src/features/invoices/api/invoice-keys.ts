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
  /** The active Contracts a month's drafts can be made for. */
  draftContracts: (actor: QueryActor, propertyId: string) =>
    actorQueryKey(actor, { ...own, resource: 'draft-contracts', propertyId }),
};

/** Current-revision invoice, payment and Debt reads at one Property. */
export const invoiceRefreshPolicy = (actor: QueryActor, propertyId: string) =>
  moduleRefreshPolicy(actor, 'invoices', propertyId);
