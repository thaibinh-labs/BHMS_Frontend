import { z } from 'zod';

import { validationIssue } from '@/lib/i18n/validation-issue';

import { uuidSchema } from './api-contracts';
import type { ApiError } from './api-error';

export const auditIdSchema = uuidSchema.refine(
  (value) => value !== '00000000-0000-0000-0000-000000000000',
  validationIssue('common:iDMustNotBeEmpty'),
);

export const auditTimestampSchema = z
  .string()
  .datetime({ offset: true })
  .refine(
    (value) => Number.isFinite(Date.parse(value)),
    validationIssue('common:invalidTimestamp'),
  );

const optionalText = (max: number) =>
  z.preprocess(
    (value) => (typeof value === 'string' ? value.trim() || undefined : value),
    z.string().max(max).optional(),
  );

const scopeAndDates = {
  propertyId: auditIdSchema.optional(),
  fromUtc: auditTimestampSchema.optional(),
  toUtc: auditTimestampSchema.optional(),
};

const validateDates = (
  value: {
    fromUtc?: string;
    toUtc?: string;
  },
  ctx: z.RefinementCtx,
) => {
  if (Boolean(value.fromUtc) !== Boolean(value.toUtc))
    ctx.addIssue({
      code: 'custom',
      path: [value.fromUtc ? 'toUtc' : 'fromUtc'],
      params: { validationKey: 'common:bothStartAndEndTimesAreRequired' },
    });
  if (
    value.fromUtc &&
    value.toUtc &&
    Date.parse(value.fromUtc) >= Date.parse(value.toUtc)
  )
    ctx.addIssue({
      code: 'custom',
      path: ['toUtc'],
      params: { validationKey: 'common:endTimeMustBeAfterStartTime' },
    });
};

/** Shared request vocabulary only; safe response projections remain feature-owned. */
export const auditFiltersSchema = z
  .object({
    ...scopeAndDates,
    actorId: auditIdSchema.optional(),
    actorKind: z.enum(['User', 'System']).optional(),
    action: optionalText(128),
    resourceType: optionalText(128),
    resourceId: auditIdSchema.optional(),
    outcome: z.enum(['Succeeded', 'Denied']).optional(),
    reasonCode: optionalText(128),
    workflowReference: optionalText(128),
    limit: z.number().int().min(1).max(100).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    validateDates(value, ctx);
    if (value.resourceId && !value.resourceType)
      ctx.addIssue({
        code: 'custom',
        path: ['resourceType'],
        params: { validationKey: 'common:selectAResourceType' },
      });
    if (value.actorKind === 'System' && value.actorId)
      ctx.addIssue({
        code: 'custom',
        path: ['actorId'],
        params: { validationKey: 'common:systemActorsDoNotHaveUserIDs' },
      });
  });

export const auditActorFiltersSchema = z
  .object({
    ...scopeAndDates,
    search: optionalText(100),
    limit: z.number().int().min(1).max(50).optional(),
  })
  .strict()
  .superRefine(validateDates);

export const auditContinuationSchema = z
  .object({
    cursor: z.string().min(1).max(8192),
  })
  .strict();

export const auditEventRequestSchema = z.union([
  auditContinuationSchema,
  auditFiltersSchema,
]);

export const auditActorRequestSchema = z.union([
  auditContinuationSchema,
  auditActorFiltersSchema,
]);

export type AuditFilters = z.output<typeof auditFiltersSchema>;
export type AuditActorFilters = z.output<typeof auditActorFiltersSchema>;
export type AuditEventRequest = z.output<typeof auditEventRequestSchema>;
export type AuditActorRequest = z.output<typeof auditActorRequestSchema>;

export const normalizeAuditFilters = (input: unknown): AuditFilters =>
  auditFiltersSchema.parse(input);

const fields = [
  'propertyId',
  'actorId',
  'actorKind',
  'action',
  'resourceType',
  'resourceId',
  'outcome',
  'reasonCode',
  'workflowReference',
  'fromUtc',
  'toUtc',
  'limit',
  'cursor',
  'search',
] as const;

/** Explicit mapping keeps UI-only parameters out of the HTTP query. */
export const auditRequestParameters = (
  input: AuditEventRequest | AuditActorRequest,
) =>
  Object.fromEntries(
    Object.entries(input)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => [key[0].toUpperCase() + key.slice(1), value]),
  );

export const auditFieldErrors = (error: Pick<ApiError, 'fieldErrors'>) =>
  Object.entries(error.fieldErrors).reduce<Record<string, string[]>>(
    (result, [key, messages]) => {
      const leaf = key.split('.').at(-1) ?? key;
      const field =
        fields.find((field) => field.toLowerCase() === leaf.toLowerCase()) ??
        key;
      result[field] = [...(result[field] ?? []), ...messages];

      return result;
    },
    {},
  );
