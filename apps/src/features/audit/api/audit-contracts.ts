import { z } from 'zod';

import { auditIdSchema, auditTimestampSchema } from '@/lib/audit-search';

export type {
  AuditFilters,
  AuditActorFilters,
  AuditEventRequest,
  AuditActorRequest,
} from '@/lib/audit-search';

const currentIdentitySchema = z.object({
  code: z.string().nullable(),
  name: z.string().nullable(),
});

export const auditSummarySchema = z.object({
  id: auditIdSchema,
  occurredAtUtc: auditTimestampSchema,
  actor: z.object({
    kind: z.string(),
    id: auditIdSchema.nullable(),
    currentDisplayName: z.string().nullable(),
  }),
  action: z.string(),
  resource: z.object({
    type: z.string(),
    id: auditIdSchema.nullable(),
    reference: z.string().nullable(),
    current: currentIdentitySchema.nullable(),
  }),
  property: z
    .object({ id: auditIdSchema, current: currentIdentitySchema.nullable() })
    .nullable(),
  outcome: z.string(),
  reasonCode: z.string().nullable(),
  workflowReference: z.string().nullable(),
});

export const auditChangeSchema = z
  .object({
    name: z.string(),
    before: z.string().nullable(),
    after: z.string().nullable(),
    isRedacted: z.boolean(),
  })
  .refine(
    (value) =>
      !value.isRedacted || (value.before === null && value.after === null),
  );

const auditReferenceSchema = z.object({
  type: z.string(),
  id: auditIdSchema,
  propertyId: auditIdSchema.nullable(),
  current: currentIdentitySchema.nullable(),
});

export type AuditReference = z.infer<typeof auditReferenceSchema>;

export const auditDetailSchema = z
  .object({
    event: auditSummarySchema,
    requiredCapability: z.string().nullable(),
    actorAccessSnapshot: z.object({
      isRedacted: z.boolean(),
      kind: z.string(),
      id: auditIdSchema.nullable(),
      roles: z.array(z.object({ id: auditIdSchema, name: z.string() })),
      capabilities: z.array(z.string()),
    }),
    changes: z.array(auditChangeSchema),
    references: z.array(auditReferenceSchema).default([]),
    businessReason: z.string().nullable(),
    isBusinessReasonRedacted: z.boolean(),
    traceId: z.string().nullable(),
  })
  .refine(
    (value) => !value.isBusinessReasonRedacted || value.businessReason === null,
  );

export const auditActorSchema = z.object({
  id: auditIdSchema,
  displayName: z.string(),
  isActive: z.boolean(),
});

const optionSchema = z.object({ code: z.string(), label: z.string() });

export const auditFilterOptionsSchema = z.object({
  actions: z.array(optionSchema),
  resourceTypes: z.array(optionSchema),
  outcomes: z.array(optionSchema),
  actorKinds: z.array(optionSchema),
});

export const auditPageSchema = <T extends z.ZodTypeAny>(item: T) =>
  z
    .object({
      items: z.array(item),
      hasMore: z.boolean(),
      nextCursor: z.string().min(1).nullable(),
      effectiveFromUtc: auditTimestampSchema.nullable(),
      effectiveToUtc: auditTimestampSchema,
    })
    .refine(
      (value) =>
        value.hasMore === (value.nextCursor !== null) &&
        (!value.hasMore || value.items.length > 0),
    )
    .refine(
      (value) =>
        value.effectiveFromUtc === null ||
        Date.parse(value.effectiveFromUtc) < Date.parse(value.effectiveToUtc),
    );

export type AuditSummary = z.infer<typeof auditSummarySchema>;
export type AuditDetail = z.infer<typeof auditDetailSchema>;
export type AuditChange = z.infer<typeof auditChangeSchema>;
export type AuditActor = z.infer<typeof auditActorSchema>;
export type AuditFilterOptions = z.infer<typeof auditFilterOptionsSchema>;
export type AuditPage<T> = {
  items: T[];
  hasMore: boolean;
  nextCursor: string | null;
  effectiveFromUtc: string | null;
  effectiveToUtc: string;
};
