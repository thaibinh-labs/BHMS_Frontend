import type { AuditActorFilters, AuditFilters } from '@/lib/audit-search';
import { actorQueryKey, type QueryActor } from '@/lib/query-keys';

const own = { module: 'audit' } as const;

export const auditKeys = {
  events: (
    actor: QueryActor,
    propertyId: string | null,
    filters: Readonly<AuditFilters>,
    runId: string,
  ) =>
    actorQueryKey(
      actor,
      { ...own, resource: 'events', propertyId },
      filters,
      runId,
    ),
  actors: (
    actor: QueryActor,
    propertyId: string | null,
    filters: Readonly<AuditActorFilters>,
    runId: string,
  ) =>
    actorQueryKey(
      actor,
      { ...own, resource: 'actors', propertyId },
      filters,
      runId,
    ),
  detail: (actor: QueryActor, propertyId: string | null, eventId: string) =>
    actorQueryKey(actor, { ...own, resource: 'detail', propertyId, eventId }),
  filterOptions: (actor: QueryActor, propertyId: string | null) =>
    actorQueryKey(actor, { ...own, resource: 'filter-options', propertyId }),
};
