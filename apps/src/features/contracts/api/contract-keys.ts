import {
  actorQueryKey,
  moduleRefreshPolicy,
  type QueryActor,
} from '@/lib/query-keys';

const own = { module: 'contracts' } as const;

/**
 * The holder name is personal data, so it never enters a key: `holder` is `'none'` or an
 * opaque per-submission id. `criteria` holds only the URL-owned, non-personal filters.
 */
export type ContractSearchKey = {
  criteria: string;
  holder: 'none' | number;
  page: number;
};

export const contractKeys = {
  search: (actor: QueryActor, propertyId: string, input: ContractSearchKey) =>
    actorQueryKey(
      actor,
      { ...own, resource: 'contract-search', propertyId },
      input,
    ),
  contract: (actor: QueryActor, propertyId: string, contractId: string) =>
    actorQueryKey(actor, {
      ...own,
      resource: 'contract',
      propertyId,
      contractId,
    }),
  deposits: (actor: QueryActor, propertyId: string, input: DepositSearchKey) =>
    actorQueryKey(
      actor,
      { ...own, resource: 'deposit-search', propertyId },
      input,
    ),
  /** The id is the version: a stored file is never replaced under the same id. */
  attachment: (
    actor: QueryActor,
    propertyId: string,
    contractId: string,
    attachmentId: string,
  ) =>
    actorQueryKey(actor, {
      ...own,
      resource: 'contract-attachment',
      propertyId,
      contractId,
      attachmentId,
    }),
  /** Room names are not personal data, so the typed code may sit in the key. */
  roomOptions: (actor: QueryActor, propertyId: string, search: string) =>
    actorQueryKey(
      actor,
      { ...own, resource: 'room-options', propertyId },
      { search },
    ),
};

/** Deposit filters are not personal data, so the criteria sit in the key. */
export type DepositSearchKey = { criteria: string; page: number };

/** Current-revision Contract reads at one Property. */
export const contractRefreshPolicy = (actor: QueryActor, propertyId: string) =>
  moduleRefreshPolicy(actor, 'contracts', propertyId);
