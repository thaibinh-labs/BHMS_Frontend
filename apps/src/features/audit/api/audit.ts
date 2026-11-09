import type { z } from 'zod';

import { api } from '@/lib/api-client';
import { parseContract } from '@/lib/api-contracts';
import { createApiError } from '@/lib/api-error';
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

// Failures surface as ApiError like server responses, so screens branch on one shape.
const parseId = (value: string) => {
  if (!auditIdSchema.safeParse(value).success)
    throw createApiError('not-found', { status: 404, code: 'invalid_id' });
};

const parseRequest = <Schema extends z.ZodTypeAny>(
  schema: Schema,
  value: unknown,
): z.output<Schema> => {
  const result = schema.safeParse(value);
  if (!result.success)
    throw createApiError('validation', { code: 'invalid_request' });

  return result.data;
};

export type AuditReadOptions = {
  signal?: AbortSignal;
  propertyId?: string | null;
};

const expectedProperty = (
  input: AuditEventRequest | AuditActorRequest,
  options: AuditReadOptions,
) => {
  if (options.propertyId !== undefined && options.propertyId !== null)
    parseId(options.propertyId);
  const requested = 'propertyId' in input ? input.propertyId : undefined;
  if (
    options.propertyId !== undefined &&
    requested !== undefined &&
    requested !== options.propertyId
  )
    throw createApiError('validation', { code: 'conflicting_property' });

  return options.propertyId ?? requested;
};

export const auditApi = {
  list: async (
    input: AuditEventRequest = {},
    options: AuditReadOptions = {},
  ) => {
    const parsed = parseRequest(auditEventRequestSchema, input);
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
    parseId(id);
    if (options.propertyId !== undefined && options.propertyId !== null)
      parseId(options.propertyId);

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
    const parsed = parseRequest(auditActorRequestSchema, input);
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
