import { z } from 'zod';

import {
  amountSchema,
  dateOnlySchema,
  integerSchema,
  moneyInput,
  optional,
  optionalText,
  pageSchema,
  requiredText,
  signedAmountSchema,
  uuidSchema,
  versionSchema,
} from '@/lib/api-contracts';
import { businessToday, isCalendarDate } from '@/lib/business-date';
import { validationIssue } from '@/lib/i18n/validation-issue';

import { settlementStatusValues } from './invoice-contracts';

export const paymentMethodValues = ['cash', 'bank_transfer'] as const;
export const paymentStatusValues = [
  'recorded',
  'partially_refunded',
  'refunded',
  'voided',
] as const;

export type PaymentMethod = (typeof paymentMethodValues)[number];
export type PaymentStatus = (typeof paymentStatusValues)[number];

/** The backend takes at most 100 allocations in one request. */
export const maxAllocations = 100;

const positive = moneyInput.refine(
  (value) => value > 0,
  validationIssue('invoices:amountAboveZero'),
);

/** A day that has already come, in the business calendar. */
const pastOrToday = z
  .string()
  .refine(isCalendarDate, validationIssue('invoices:enterADate'))
  .refine(
    (value) => value <= businessToday(),
    validationIssue('invoices:dateCannotBeInTheFuture'),
  );

/**
 * One row of the allocation editor per invoice that still owes money. A blank amount
 * leaves that invoice out, so only the amounts typed are sent.
 */
const allocationsInput = z
  .array(
    z.object({
      invoiceId: uuidSchema,
      amount: optional(positive),
    }),
  )
  .transform((rows) =>
    rows.flatMap(({ invoiceId, amount }) =>
      amount === null ? [] : [{ invoiceId, amount }],
    ),
  )
  .pipe(
    z
      .array(z.object({ invoiceId: uuidSchema, amount: z.number() }))
      .max(maxAllocations),
  );

const allocated = (rows: readonly { amount: number }[]) =>
  rows.reduce((sum, row) => sum + row.amount, 0);

const paymentFields = {
  amount: positive,
  paymentDate: pastOrToday,
  method: z.enum(paymentMethodValues),
  reference: optional(requiredText(100)),
  note: optionalText(500),
  allocations: allocationsInput,
};
type PaymentChecked = {
  amount: number;
  method: PaymentMethod;
  reference: string | null;
  allocations: { amount: number }[];
};
const paymentChecks = <T extends z.ZodType<PaymentChecked>>(schema: T) =>
  schema
    .refine(
      (value) => value.method !== 'bank_transfer' || value.reference !== null,
      {
        path: ['reference'],
        params: { validationKey: 'invoices:transferNeedsReference' },
      },
    )
    .refine((value) => allocated(value.allocations) <= value.amount, {
      path: ['allocations'],
      params: { validationKey: 'invoices:allocatedAboveAmount' },
    });

export const paymentRecordSchema = paymentChecks(
  z.object({ contractId: optional(uuidSchema), ...paymentFields }),
);

/** A payment recorded in place of a voided one; it keeps that payment's Contract. */
export const replacementSchema = paymentChecks(z.object(paymentFields));

const correctionReason = requiredText(500, true);

export const reverseAllocationSchema = z.object({
  reason: correctionReason,
  version: versionSchema,
});

/** Voids a payment, with or without a payment recorded in its place. */
export const voidPaymentSchema = z.object({
  reason: correctionReason,
  version: versionSchema,
  replacement: replacementSchema.nullable(),
});

/** The void as typed: the replacement fields are checked only when one is made. */
export const voidFormSchema = z.discriminatedUnion('replace', [
  z.object({
    replace: z.literal(false),
    reason: correctionReason,
    version: versionSchema,
  }),
  z.object({
    replace: z.literal(true),
    reason: correctionReason,
    version: versionSchema,
    replacement: replacementSchema,
  }),
]);

/** Pays back part of what a payment still holds; `unallocated` is the most it can be. */
export const refundSchema = (unallocated: number) =>
  z
    .object({
      amount: positive,
      refundDate: pastOrToday,
      method: z.enum(paymentMethodValues),
      reference: optional(requiredText(100)),
      reason: correctionReason,
      version: versionSchema,
    })
    .refine((value) => value.amount <= unallocated, {
      path: ['amount'],
      params: { validationKey: 'invoices:refundAboveUnallocated' },
    })
    .refine(
      (value) => value.method !== 'bank_transfer' || value.reference !== null,
      {
        path: ['reference'],
        params: { validationKey: 'invoices:transferNeedsReference' },
      },
    );

/** Allocates part of what a payment still holds; `unallocated` is the most it can give. */
export const paymentAllocateSchema = (unallocated: number) =>
  z
    .object({ allocations: allocationsInput, version: versionSchema })
    .refine((value) => value.allocations.length > 0, {
      path: ['allocations'],
      params: { validationKey: 'invoices:enterAnAllocation' },
    })
    .refine((value) => allocated(value.allocations) <= unallocated, {
      path: ['allocations'],
      params: { validationKey: 'invoices:allocatedAboveUnallocated' },
    });

const searchFilters = {
  contractId: optional(uuidSchema),
  code: optional(requiredText(64)),
  from: optional(dateOnlySchema),
  to: optional(dateOnlySchema),
  method: optional(z.enum(paymentMethodValues)),
  unallocatedOnly: z.boolean().nullable().default(null),
  status: optional(z.enum(paymentStatusValues)),
};
const range = {
  check: (value: { from: string | null; to: string | null }) =>
    !value.from || !value.to || value.to >= value.from,
  issue: { path: ['to'], params: { validationKey: 'invoices:toBeforeFrom' } },
};

export const paymentSearchSchema = z
  .object({
    ...searchFilters,
    page: z.number().int().min(1).default(1),
    pageSize: z.number().int().min(1).max(100).default(20),
  })
  .refine(range.check, range.issue);

export const paymentTotalsRequestSchema = z
  .object(searchFilters)
  .refine(range.check, range.issue);

export const paymentSummarySchema = z.object({
  id: uuidSchema,
  code: z.string(),
  contractId: uuidSchema.nullable(),
  contractCode: z.string().nullable(),
  amount: amountSchema,
  unallocated: amountSchema,
  paymentDate: dateOnlySchema,
  method: z.enum(paymentMethodValues),
  reference: z.string().nullable(),
  status: z.enum(paymentStatusValues),
});

export const paymentPageSchema = pageSchema(paymentSummarySchema);

export const paymentTotalsSchema = z.object({
  count: integerSchema,
  total: amountSchema,
  cash: amountSchema,
  bankTransfer: amountSchema,
});

const instant = z.string();

export const paymentSchema = z.object({
  id: uuidSchema,
  code: z.string(),
  contractId: uuidSchema.nullable(),
  contractCode: z.string().nullable(),
  amount: amountSchema,
  allocated: amountSchema,
  refunded: amountSchema,
  unallocated: amountSchema,
  paymentDate: dateOnlySchema,
  method: z.enum(paymentMethodValues),
  reference: z.string().nullable(),
  note: z.string().nullable(),
  status: z.enum(paymentStatusValues),
  voidedAt: instant.nullable(),
  voidReason: z.string().nullable(),
  replacesPaymentId: uuidSchema.nullable(),
  replacedByPaymentId: uuidSchema.nullable(),
  allocations: z.array(
    z.object({
      id: uuidSchema,
      invoiceId: uuidSchema,
      invoiceCode: z.string().nullable(),
      roomCode: z.string(),
      // A reversal is negative.
      amount: signedAmountSchema,
      reversesAllocationId: uuidSchema.nullable(),
      reversed: z.boolean(),
      reason: z.string().nullable(),
      createdAt: instant,
    }),
  ),
  refunds: z.array(
    z.object({
      id: uuidSchema,
      amount: amountSchema,
      refundDate: dateOnlySchema,
      method: z.enum(paymentMethodValues),
      reference: z.string().nullable(),
      reason: z.string(),
      createdAt: instant,
    }),
  ),
  created: instant,
  version: versionSchema,
});

export const paymentChangedSchema = z.object({
  id: uuidSchema,
  version: versionSchema,
});

const debtFilters = {
  contractId: optional(uuidSchema),
  roomCode: optional(requiredText(64)),
  overdueOnly: z.boolean().nullable().default(null),
  recipient: optional(requiredText(200)),
  dueFrom: optional(dateOnlySchema),
  dueTo: optional(dateOnlySchema),
  minOutstanding: optional(moneyInput),
  maxOutstanding: optional(moneyInput),
};
const debtRanges = <T extends z.ZodType<DebtRange>>(schema: T) =>
  schema
    .refine(
      (value) => !value.dueFrom || !value.dueTo || value.dueTo >= value.dueFrom,
      { path: ['dueTo'], params: { validationKey: 'invoices:toBeforeFrom' } },
    )
    .refine(
      (value) =>
        value.minOutstanding === null ||
        value.maxOutstanding === null ||
        value.maxOutstanding >= value.minOutstanding,
      {
        path: ['maxOutstanding'],
        params: { validationKey: 'invoices:maxBelowMin' },
      },
    );
type DebtRange = {
  dueFrom: string | null;
  dueTo: string | null;
  minOutstanding: number | null;
  maxOutstanding: number | null;
};

/** Issued invoices that still owe money; also read for the invoices a payment can go to. */
export const debtSearchSchema = debtRanges(
  z.object({
    ...debtFilters,
    page: z.number().int().min(1).default(1),
    pageSize: z.number().int().min(1).max(100).default(20),
  }),
);

export const debtTotalsRequestSchema = debtRanges(z.object(debtFilters));

export const debtTotalsSchema = z.object({
  invoiceCount: integerSchema,
  outstanding: amountSchema,
  overdue: amountSchema,
});

export const debtRowSchema = z.object({
  invoiceId: uuidSchema,
  code: z.string(),
  contractId: uuidSchema,
  contractCode: z.string(),
  roomCode: z.string(),
  recipientName: z.string(),
  month: z.string(),
  dueDate: dateOnlySchema,
  total: amountSchema,
  paid: amountSchema,
  outstanding: amountSchema,
  settlementStatus: z.enum(settlementStatusValues),
  overdue: z.boolean(),
});

export const debtPageSchema = pageSchema(debtRowSchema);

/** The payment fields as typed, shared by recording and by a replacement. */
export type PaymentFieldValues = {
  amount: string;
  paymentDate: string;
  method: PaymentMethod;
  reference: string;
  note: string;
  allocations: { invoiceId: string; amount: string }[];
};
export type PaymentRecordValues = PaymentFieldValues & { contractId: string };
export type VoidValues = {
  replace: boolean;
  reason: string;
  version: number;
  replacement: PaymentFieldValues;
};
export type RefundValues = {
  amount: string;
  refundDate: string;
  method: PaymentMethod;
  reference: string;
  reason: string;
  version: number;
};
// Written out: preprocessed fields would otherwise infer as required `unknown`.
export type PaymentSearchInput = {
  contractId?: string | null;
  code?: string | null;
  from?: string | null;
  to?: string | null;
  method?: PaymentMethod | null;
  unallocatedOnly?: boolean | null;
  status?: PaymentStatus | null;
  page?: number;
  pageSize?: number;
};
export type DebtSearchInput = {
  contractId?: string | null;
  roomCode?: string | null;
  overdueOnly?: boolean | null;
  recipient?: string | null;
  dueFrom?: string | null;
  dueTo?: string | null;
  minOutstanding?: string | null;
  maxOutstanding?: string | null;
  page?: number;
  pageSize?: number;
};
export type PaymentSummary = z.output<typeof paymentSummarySchema>;
export type Payment = z.output<typeof paymentSchema>;
export type DebtRow = z.output<typeof debtRowSchema>;
