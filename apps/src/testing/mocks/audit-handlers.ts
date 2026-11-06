import { HttpResponse, http, type JsonBodyType } from 'msw';
import { z } from 'zod';

import { apiRoutes } from '@/lib/api-routes';
import {
  auditActorRequestSchema,
  auditEventRequestSchema,
  auditIdSchema,
  type AuditActorFilters,
  type AuditFilters,
} from '@/lib/audit-search';

import {
  auditFixtureActors,
  auditFixtureDetails,
  auditFixtureNow,
  auditFixtureOptions,
} from './audit-fixtures';

export type AuditMockReader = {
  id: string;
  accessVersion: string;
  hasGlobalAccess: boolean;
  propertyIds: string[];
};

export const auditMockProblem = (
  status: number,
  code: string,
  errors?: Record<string, string[]>,
) =>
  HttpResponse.json(
    {
      title: 'Synthetic Audit request failed.',
      code,
      ...(errors ? { errors } : {}),
    },
    {
      status,
      headers: { 'Cache-Control': 'private, no-store' },
    },
  );

/** In-memory cursor simulation only; tokens are not encrypted and never leave MSW. */
export const createAuditHandlers = (
  authenticate: (request: Request) => AuditMockReader | null,
) => {
  type Filters = AuditFilters & AuditActorFilters;
  type Continuation = {
    purpose: 'events' | 'actors';
    reader: string;
    revision: string;
    filters: Filters;
    offset: number;
  };
  const cursors = new Map<string, Continuation>();
  let nextToken = 0;

  const fail = (
    status: number,
    code: string,
    errors?: Record<string, string[]>,
  ): never => {
    throw { status, code, errors };
  };

  const json = (body: JsonBodyType) =>
    HttpResponse.json(body, {
      headers: { 'Cache-Control': 'private, no-store' },
    });

  const authorized = (request: Request) => {
    const reader = authenticate(request);
    if (!reader) return fail(401, 'authentication_required');
    if (!reader.hasGlobalAccess && !reader.propertyIds.length)
      return fail(403, 'forbidden');

    return reader;
  };

  const scope = (reader: AuditMockReader, propertyId?: string) => {
    if (propertyId && !reader.propertyIds.includes(propertyId))
      return fail(404, 'resource_not_found');
  };

  const run = (action: () => HttpResponse) => {
    try {
      return action();
    } catch (error) {
      if (error instanceof z.ZodError)
        return auditMockProblem(
          400,
          'validation_failed',
          Object.fromEntries(
            error.issues.map((issue) => {
              const name = String(issue.path[0] ?? 'query');

              return [name[0].toUpperCase() + name.slice(1), [issue.message]];
            }),
          ),
        );
      const failure = error as {
        status: number;
        code: string;
        errors?: Record<string, string[]>;
      };

      return auditMockProblem(failure.status, failure.code, failure.errors);
    }
  };

  const prepare = (request: Request, purpose: 'events' | 'actors') => {
    const reader = authorized(request);
    const raw = Object.fromEntries(
      [...new URL(request.url).searchParams].map(([key, value]) => [
        key[0].toLowerCase() + key.slice(1),
        key.toLowerCase() === 'limit' ? Number(value) : value,
      ]),
    );
    const parsed = (
      purpose === 'events' ? auditEventRequestSchema : auditActorRequestSchema
    ).parse(raw);
    let filters: Filters;
    let offset = 0;

    if ('cursor' in parsed) {
      const cursor = cursors.get(parsed.cursor);
      if (
        !cursor ||
        cursor.purpose !== purpose ||
        cursor.reader !== reader.id ||
        cursor.revision !== reader.accessVersion
      )
        return fail(400, 'validation_failed', { cursor: ['Restart search.'] });
      filters = cursor.filters;
      offset = cursor.offset;
    } else {
      const full =
        purpose === 'events' &&
        (('resourceId' in parsed && parsed.resourceId) ||
          ('workflowReference' in parsed && parsed.workflowReference));
      filters = {
        ...parsed,
        fromUtc: parsed.fromUtc ?? (full ? undefined : '2026-10-15T12:00:00Z'),
        toUtc: parsed.toUtc ?? auditFixtureNow,
        limit: parsed.limit ?? (purpose === 'events' ? 50 : 20),
      };
    }

    scope(reader, filters.propertyId);
    const records = auditFixtureDetails.filter(
      ({ event }) =>
        (reader.hasGlobalAccess ||
          ((event.property?.id ?? null) !== null &&
            reader.propertyIds.includes(event.property!.id))) &&
        (!filters.propertyId ||
          (event.property?.id ?? null) === filters.propertyId) &&
        (!filters.fromUtc ||
          Date.parse(event.occurredAtUtc) >= Date.parse(filters.fromUtc)) &&
        Date.parse(event.occurredAtUtc) < Date.parse(filters.toUtc!),
    );

    return { reader, filters, offset, records };
  };

  const page = <T extends JsonBodyType>(
    items: T[],
    prepared: ReturnType<typeof prepare>,
    purpose: 'events' | 'actors',
  ) => {
    const { reader, filters, offset } = prepared;
    const selected = items.slice(offset, offset + filters.limit!);
    const hasMore = offset + selected.length < items.length;
    let nextCursor: string | null = null;

    if (hasMore) {
      nextCursor = `synthetic-audit-${++nextToken}`;
      cursors.set(nextCursor, {
        purpose,
        reader: reader.id,
        revision: reader.accessVersion,
        filters,
        offset: offset + selected.length,
      });
    }

    return json({
      items: selected,
      hasMore,
      nextCursor,
      effectiveFromUtc: filters.fromUtc ?? null,
      effectiveToUtc: filters.toUtc!,
    });
  };

  return [
    http.get(`*${apiRoutes.audit.collection}`, ({ request }) =>
      run(() => {
        const prepared = prepare(request, 'events');
        const { filters } = prepared;
        const items = prepared.records
          .map((record) => record.event)
          .filter((event) =>
            (
              [
                'actorId',
                'actorKind',
                'action',
                'resourceType',
                'resourceId',
                'outcome',
                'reasonCode',
                'workflowReference',
              ] as const
            ).every(
              (key) =>
                !filters[key] ||
                filters[key] ===
                  {
                    actorId: event.actor.id,
                    actorKind: event.actor.kind,
                    resourceType: event.resource.type,
                    resourceId: event.resource.id,
                    action: event.action,
                    outcome: event.outcome,
                    reasonCode: event.reasonCode,
                    workflowReference: event.workflowReference,
                  }[key],
            ),
          )
          .sort(
            (a, b) =>
              b.occurredAtUtc.localeCompare(a.occurredAtUtc) ||
              b.id.localeCompare(a.id),
          );

        return page(items, prepared, 'events');
      }),
    ),
    http.get(`*${apiRoutes.audit.actors}`, ({ request }) =>
      run(() => {
        const prepared = prepare(request, 'actors');
        const items = auditFixtureActors
          .filter(
            (actor) =>
              prepared.records.some(
                (record) => record.event.actor.id === actor.id,
              ) &&
              (!prepared.filters.search ||
                actor.displayName
                  .toLocaleLowerCase()
                  .includes(prepared.filters.search.toLocaleLowerCase())),
          )
          .sort(
            (a, b) =>
              a.displayName.localeCompare(b.displayName) ||
              a.id.localeCompare(b.id),
          );

        return page(items, prepared, 'actors');
      }),
    ),
    http.get(`*${apiRoutes.audit.filterOptions}`, ({ request }) =>
      run(() => {
        authorized(request);

        return json(auditFixtureOptions);
      }),
    ),
    http.get(`*${apiRoutes.audit.detail(':eventId')}`, ({ request, params }) =>
      run(() => {
        const reader = authorized(request);
        const id = auditIdSchema.parse(params.eventId);
        const detail = auditFixtureDetails.find(
          (record) => record.event.id === id,
        );
        if (
          !detail ||
          (!reader.hasGlobalAccess &&
            ((detail.event.property?.id ?? null) === null ||
              !reader.propertyIds.includes(detail.event.property!.id)))
        )
          return fail(404, 'resource_not_found');
        if (reader.hasGlobalAccess) return json(detail);

        return json({
          ...detail,
          references: [],
          changes: detail.changes.map((change) => ({
            ...change,
            before: null,
            after: null,
            isRedacted: true,
          })),
          businessReason: null,
          isBusinessReasonRedacted:
            detail.businessReason !== null || detail.isBusinessReasonRedacted,
          actorAccessSnapshot: {
            ...detail.actorAccessSnapshot,
            isRedacted: true,
            roles: detail.actorAccessSnapshot.roles.map((role) => ({
              ...role,
              name: '',
            })),
            capabilities: [],
          },
        });
      }),
    ),
  ];
};
