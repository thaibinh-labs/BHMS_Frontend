import {
  actorQueryKey,
  moduleRefreshPolicy,
  type QueryActor,
} from '@/lib/query-keys';

const own = { module: 'reports' } as const;

/**
 * Reports span Properties, so no key carries a `propertyId`: the Property selection is a
 * parameter, and a switch of the header Property does not cancel a report. `scope` is the sorted
 * selected ids; `criteria` holds only URL-owned, non-personal filters.
 */
export const reportKeys = {
  operationalSummary: (actor: QueryActor, scope: string) =>
    actorQueryKey(
      actor,
      { ...own, resource: 'operational-summary' },
      { scope },
    ),
  /** A financial read; `criteria` is the period and filters, never personal data. */
  financial: (
    actor: QueryActor,
    resource: 'summary' | 'revenue-series' | 'debt-breakdown',
    input: { scope: string; criteria: string },
  ) =>
    actorQueryKey(actor, { ...own, resource: `financial-${resource}` }, input),
  financialPage: (
    actor: QueryActor,
    report: 'revenue' | 'debt' | 'deposits',
    input: { scope: string; criteria: string; page: number },
  ) =>
    actorQueryKey(
      actor,
      { ...own, resource: 'financial-page', view: report },
      input,
    ),
  /** One drilldown page of one report. */
  operationalPage: (
    actor: QueryActor,
    report: 'rooms' | 'contracts' | 'occupants',
    input: { scope: string; criteria: string; page: number },
  ) =>
    actorQueryKey(
      actor,
      { ...own, resource: 'operational-page', view: report },
      input,
    ),
};

/** Every current-revision report read of this actor, for a refresh. */
export const reportRefreshPolicy = (actor: QueryActor) =>
  moduleRefreshPolicy(actor, 'reports');
