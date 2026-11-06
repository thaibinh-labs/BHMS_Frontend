import { api } from '@/lib/api-client';
import { parseContract } from '@/lib/api-contracts';
import { apiRoutes } from '@/lib/api-routes';
import {
  auditActorRequestSchema,
  auditEventRequestSchema,
  auditIdSchema,
  auditRequestParameters,
  type AuditActorRequest,
  type AuditEventRequest,
} from '@/lib/audit-search';

import {
  auditActorSchema,
  auditDetailSchema,
  auditFilterOptionsSchema,
  auditPageSchema,
  auditSummarySchema,
} from './audit-contracts';

export type AuditReadOptions = {
  signal?: AbortSignal;
  propertyId?: string | null;
};

const expectedProperty = (
  input: AuditEventRequest | AuditActorRequest,
  options: AuditReadOptions,
) => {
  if (options.propertyId !== undefined && options.propertyId !== null)
    auditIdSchema.parse(options.propertyId);
  const requested = 'propertyId' in input ? input.propertyId : undefined;
  if (
    options.propertyId !== undefined &&
    requested !== undefined &&
    requested !== options.propertyId
  )
    throw new Error('Conflicting Audit Property.');

  return options.propertyId ?? requested;
};

export const auditApi = {
  list: async (
    input: AuditEventRequest = {},
    options: AuditReadOptions = {},
  ) => {
    const parsed = auditEventRequestSchema.parse(input);
    expectedProperty(parsed, options);
    const request =
      !('cursor' in parsed) && options.propertyId
        ? { ...parsed, propertyId: options.propertyId }
        : parsed;
    const propertyId = expectedProperty(request, options);

    return parseContract(
      auditPageSchema(auditSummarySchema).refine(
        (page) =>
          !propertyId ||
          page.items.every(
            (event) => (event.property?.id ?? null) === propertyId,
          ),
      ),
      await api.get<unknown>(apiRoutes.audit.collection, {
        signal: options.signal,
        params: auditRequestParameters(request),
      }),
    );
  },
  detail: async (id: string, options: AuditReadOptions = {}) => {
    auditIdSchema.parse(id);
    if (options.propertyId !== undefined && options.propertyId !== null)
      auditIdSchema.parse(options.propertyId);

    return parseContract(
      auditDetailSchema.refine(
        (detail) =>
          detail.event.id === id &&
          (!options.propertyId ||
            (detail.event.property?.id ?? null) === options.propertyId),
      ),
      await api.get<unknown>(apiRoutes.audit.detail(id), {
        signal: options.signal,
      }),
    );
  },
  actors: async (
    input: AuditActorRequest = {},
    options: AuditReadOptions = {},
  ) => {
    const parsed = auditActorRequestSchema.parse(input);
    expectedProperty(parsed, options);
    const request =
      !('cursor' in parsed) && options.propertyId
        ? { ...parsed, propertyId: options.propertyId }
        : parsed;

    return parseContract(
      auditPageSchema(auditActorSchema),
      await api.get<unknown>(apiRoutes.audit.actors, {
        signal: options.signal,
        params: auditRequestParameters(request),
      }),
    );
  },
  filterOptions: async (signal?: AbortSignal) =>
    parseContract(
      auditFilterOptionsSchema,
      await api.get<unknown>(apiRoutes.audit.filterOptions, { signal }),
    ),
};
