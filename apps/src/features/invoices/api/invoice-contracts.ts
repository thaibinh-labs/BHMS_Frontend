import { z } from 'zod';

import {
  amountSchema,
  dateOnlySchema,
  integerSchema,
  moneyInput,
  monthSchema,
  optional,
  optionalText,
  pageSchema,
  parseContract,
  requiredText,
  signedAmountSchema,
  uuidSchema,
  versionSchema,
} from '@/lib/api-contracts';
import { isCalendarDate } from '@/lib/business-date';
import { validationIssue } from '@/lib/i18n/validation-issue';

export const invoiceStatusValues = ['draft', 'issued', 'cancelled'] as const;
export const settlementStatusValues = [
  'unpaid',
  'partially_paid',
  'paid',
] as const;

export const lineKindValues = [
  'rent',
  'prepaid_service',
  'arrears_service',
  'manual_charge',
  'manual_discount',
] as const;
export const manualKindValues = ['manual_charge', 'manual_discount'] as const;

export type InvoiceStatus = (typeof invoiceStatusValues)[number];
export type SettlementStatus = (typeof settlementStatusValues)[number];
export type LineKind = (typeof lineKindValues)[number];
export type ManualKind = (typeof manualKindValues)[number];

/** The backend takes at most 100 Contracts in one request. */
export const maxDraftContracts = 100;

export const draftsRequestSchema = z.object({
  month: monthSchema,
  contractIds: z
    .array(uuidSchema)
    .max(maxDraftContracts)
    // Only a custom issue carries its own message.
    .refine(
      (ids) => ids.length > 0,
      validationIssue('invoices:chooseAContract'),
    ),
});

export const draftResultSchema = z.object({
  contractId: uuidSchema,
  contractCode: z.string().nullable(),
  invoiceId: uuidSchema.nullable(),
  version: versionSchema.nullable(),
  failure: z
    .object({
      // An unknown code still shows the server's message.
      code: z.string(),
      message: z.string(),
      services: z.array(z.string()),
    })
    .nullable(),
});

export const draftsResponseSchema = z.object({
  results: z.array(draftResultSchema),
});

export const settlementRequestSchema = z.object({ contractId: uuidSchema });

/** What the settlement changed; `invoiceId` is null when nothing is owed. */
export const settlementResultSchema = z.object({
  invoiceId: uuidSchema.nullable(),
  version: versionSchema.nullable(),
  cancelledDrafts: integerSchema,
  reducedAmount: amountSchema,
  reversedAllocations: integerSchema,
});
export type SettlementResult = z.output<typeof settlementResultSchema>;

export const invoiceSearchSchema = z
  .object({
    code: optional(requiredText(64)),
    roomCode: optional(requiredText(64)),
    contractId: optional(uuidSchema),
    recipient: optional(requiredText(200)),
    month: optional(monthSchema),
    status: optional(z.enum(invoiceStatusValues)),
    dueFrom: optional(dateOnlySchema),
    dueTo: optional(dateOnlySchema),
    page: z.number().int().min(1).default(1),
    pageSize: z.number().int().min(1).max(100).default(20),
  })
  .refine(
    (value) => !value.dueFrom || !value.dueTo || value.dueTo >= value.dueFrom,
    {
      path: ['dueTo'],
      params: { validationKey: 'invoices:dueToBeforeDueFrom' },
    },
  );

export const invoiceSummarySchema = z.object({
  id: uuidSchema,
  code: z.string().nullable(),
  contractId: uuidSchema,
  contractCode: z.string(),
  roomId: uuidSchema,
  roomCode: z.string(),
  month: z.string(),
  status: z.enum(invoiceStatusValues),
  recipientName: z.string(),
  isSettlement: z.boolean(),
  issueDate: dateOnlySchema.nullable(),
  dueDate: dateOnlySchema,
  total: amountSchema,
  paid: amountSchema,
  outstanding: amountSchema,
  settlementStatus: z.enum(settlementStatusValues).nullable(),
  overdue: z.boolean(),
  version: versionSchema,
});

export const invoicePageSchema = pageSchema(invoiceSummarySchema);

const instant = z.string();

export const invoiceLineSchema = z.object({
  id: uuidSchema,
  kind: z.enum(lineKindValues),
  month: z.string(),
  serviceId: uuidSchema.nullable(),
  label: z.string().nullable(),
  method: z.string().nullable(),
  description: z.string().nullable(),
  reason: z.string().nullable(),
  quantity: signedAmountSchema,
  unitAmount: signedAmountSchema.nullable(),
  // A manual discount is stored negative.
  amount: signedAmountSchema,
  chargeableDays: integerSchema.nullable(),
  daysInMonth: integerSchema.nullable(),
  occupantDays: integerSchema.nullable(),
  finalizedChargeId: uuidSchema.nullable(),
});

export const invoiceSchema = z.object({
  id: uuidSchema,
  contractId: uuidSchema,
  contractCode: z.string(),
  roomId: uuidSchema,
  roomCode: z.string(),
  month: z.string(),
  code: z.string().nullable(),
  status: z.enum(invoiceStatusValues),
  isSettlement: z.boolean(),
  issueDate: dateOnlySchema.nullable(),
  dueDate: dateOnlySchema,
  note: z.string().nullable(),
  recipient: z.object({
    tenantId: uuidSchema,
    name: z.string(),
    phone: z.string().nullable(),
    email: z.string().nullable(),
  }),
  billingDay: integerSchema.nullable(),
  total: amountSchema,
  paid: amountSchema,
  outstanding: amountSchema,
  settlementStatus: z.enum(settlementStatusValues).nullable(),
  overdue: z.boolean(),
  priorOutstanding: amountSchema,
  cancelReason: z.string().nullable(),
  lines: z.array(invoiceLineSchema),
  adjustments: z.array(
    z.object({
      id: uuidSchema,
      amount: signedAmountSchema,
      description: z.string(),
      reason: z.string(),
      createdAt: instant,
    }),
  ),
  allocations: z.array(
    z.object({
      id: uuidSchema,
      paymentId: uuidSchema,
      paymentCode: z.string(),
      amount: signedAmountSchema,
      reversesAllocationId: uuidSchema.nullable(),
      reversed: z.boolean(),
      reason: z.string().nullable(),
      createdAt: instant,
    }),
  ),
  warnings: z.array(z.object({ code: z.string(), month: z.string() })),
  created: instant,
  lastModified: instant,
  version: versionSchema,
});

export const invoiceChangedSchema = z.object({
  id: uuidSchema,
  version: versionSchema,
});

/** The backend keeps at most 50 manual lines on a draft. */
export const maxManualLines = 50;

export const manualLineSchema = z.object({
  kind: z.enum(manualKindValues),
  description: requiredText(200),
  // Always positive: the kind says whether it adds or takes off.
  amount: moneyInput.refine(
    (value) => value > 0,
    validationIssue('invoices:amountAboveZero'),
  ),
  reason: requiredText(500, true),
});

export const draftSaveSchema = z.object({
  dueDate: z
    .string()
    .refine(isCalendarDate, validationIssue('invoices:enterADate')),
  note: optionalText(1000),
  lines: z.array(manualLineSchema).max(maxManualLines),
  version: versionSchema,
});

export const versionOnlySchema = z.object({ version: versionSchema });

export const draftCancelSchema = z.object({
  reason: requiredText(500, true),
  version: versionSchema,
});

/** Cancelling an issued invoice asks the same as cancelling a draft. */
export const cancelIssuedSchema = draftCancelSchema;

export const adjustDirectionValues = ['increase', 'decrease'] as const;
export type AdjustDirection = (typeof adjustDirectionValues)[number];

const adjustText = {
  description: requiredText(200),
  reason: requiredText(500, true),
  version: versionSchema,
};

/** The adjustment as typed: a direction and a positive amount. */
export const adjustFormSchema = z.object({
  direction: z.enum(adjustDirectionValues),
  amount: moneyInput.refine(
    (value) => value > 0,
    validationIssue('invoices:amountAboveZero'),
  ),
  ...adjustText,
});

/** The adjustment as sent: one signed amount, never zero. */
export const adjustInvoiceSchema = z.object({
  amount: z
    .number()
    .int()
    .refine((value) => value !== 0),
  ...adjustText,
});

export type AdjustValues = {
  direction: AdjustDirection;
  amount: string;
  description: string;
  reason: string;
  version: number;
};

export type DraftsRequest = z.input<typeof draftsRequestSchema>;
export type DraftResult = z.output<typeof draftResultSchema>;
// Written out: preprocessed fields would otherwise infer as required `unknown`.
export type InvoiceSearchInput = {
  code?: string | null;
  roomCode?: string | null;
  contractId?: string | null;
  recipient?: string | null;
  month?: string | null;
  status?: InvoiceStatus | null;
  dueFrom?: string | null;
  dueTo?: string | null;
  page?: number;
  pageSize?: number;
};
export type InvoiceSearch = z.output<typeof invoiceSearchSchema>;
export type InvoiceSummary = z.output<typeof invoiceSummarySchema>;
export type Invoice = z.output<typeof invoiceSchema>;
export type InvoiceLine = z.output<typeof invoiceLineSchema>;
export type DraftSaveInput = z.input<typeof draftSaveSchema>;
export type DraftCancelInput = z.input<typeof draftCancelSchema>;

export const parseInvoiceResponse = <S extends z.ZodType>(
  schema: S,
  response: unknown,
): z.output<S> => parseContract(schema, response);
