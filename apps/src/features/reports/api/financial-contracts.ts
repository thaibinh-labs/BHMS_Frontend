import { z } from 'zod';

import {
  amountSchema,
  dateOnlySchema,
  integerSchema,
  signedAmountSchema,
  uuidSchema,
} from '@/lib/api-contracts';

import {
  generatedAtSchema,
  maxReportProperties,
  reportPageSchema,
} from './report-contracts';

const propertyIds = z.array(uuidSchema).max(maxReportProperties).optional();
const paging = {
  page: z.number().int().min(1).optional(),
  pageSize: z.number().int().min(1).max(100).optional(),
};
const instant = z.iso.datetime({ offset: true });

export const paymentMethodValues = ['cash', 'bank_transfer'] as const;
export const revenueKindValues = [
  'collected',
  'refunded',
  'invoiced',
  'unallocated',
] as const;
export const debtBucketValues = ['days_1_7', 'days_8_30', 'over_30'] as const;

export type RevenueKind = (typeof revenueKindValues)[number];
export type DebtBucket = (typeof debtBucketValues)[number];

/** The longest period one summary covers, in days. */
export const maxSummaryDays = 366;

const periodInput = {
  from: dateOnlySchema,
  to: dateOnlySchema,
};
const inOrder = ({ from, to }: { from?: string; to?: string }) =>
  !from || !to || to >= from;

export const financialSummaryRequestSchema = z
  .object({ propertyIds, ...periodInput, compare: z.boolean().optional() })
  .refine(inOrder, { path: ['to'] });

export const revenueSeriesRequestSchema = z.object({
  propertyIds,
  months: z.number().int().min(1).max(12).optional(),
  to: dateOnlySchema.optional(),
});

export const debtBreakdownRequestSchema = z.object({ propertyIds });

export const revenueSearchRequestSchema = z
  .object({
    propertyIds,
    from: dateOnlySchema.optional(),
    to: dateOnlySchema.optional(),
    kind: z.enum(revenueKindValues).optional(),
    method: z.enum(paymentMethodValues).optional(),
    generatedAt: instant.optional(),
    ...paging,
  })
  .refine(inOrder, { path: ['to'] });

export const debtSearchRequestSchema = z
  .object({
    propertyIds,
    contractId: uuidSchema.optional(),
    roomId: uuidSchema.optional(),
    roomCode: z.string().min(1).optional(),
    overdueOnly: z.boolean().optional(),
    bucket: z.enum(debtBucketValues).optional(),
    recipient: z.string().min(1).optional(),
    dueFrom: dateOnlySchema.optional(),
    dueTo: dateOnlySchema.optional(),
    minOutstanding: z.number().int().min(0).optional(),
    maxOutstanding: z.number().int().min(0).optional(),
    generatedAt: instant.optional(),
    ...paging,
  })
  .refine(({ dueFrom, dueTo }) => inOrder({ from: dueFrom, to: dueTo }), {
    path: ['dueTo'],
  });

export const depositSearchRequestSchema = z.object({
  propertyIds,
  contractId: uuidSchema.optional(),
  roomId: uuidSchema.optional(),
  generatedAt: instant.optional(),
  ...paging,
});

export type FinancialSummaryRequest = z.input<
  typeof financialSummaryRequestSchema
>;
export type RevenueSeriesRequest = z.input<typeof revenueSeriesRequestSchema>;
export type DebtBreakdownRequest = z.input<typeof debtBreakdownRequestSchema>;
export type RevenueSearchRequest = z.input<typeof revenueSearchRequestSchema>;
export type DebtSearchRequest = z.input<typeof debtSearchRequestSchema>;
export type DepositSearchRequest = z.input<typeof depositSearchRequestSchema>;

/** Money is whole VND, a lossless digit string; a decrease is signed. */
const revenueFiguresSchema = z.object({
  gross: amountSchema,
  refunded: amountSchema,
  net: signedAmountSchema,
});

const debtFiguresSchema = z.object({
  invoiceCount: integerSchema,
  outstanding: amountSchema,
  overdue: amountSchema,
  notYetDue: amountSchema,
});

export const financialFiguresSchema = z.object({
  revenue: revenueFiguresSchema,
  invoiced: amountSchema,
  debt: debtFiguresSchema,
  deposits: z.object({ heldCount: integerSchema, heldTotal: amountSchema }),
  unallocated: z.object({ paymentCount: integerSchema, amount: amountSchema }),
});
export type FinancialFigures = z.output<typeof financialFiguresSchema>;

const rangeSchema = z.object({ from: dateOnlySchema, to: dateOnlySchema });

/** `percent` arrives as text and is null when there is no earlier amount. */
const periodChangeSchema = z.object({
  previous: signedAmountSchema,
  delta: signedAmountSchema,
  percent: z
    .union([z.string().regex(/^-?\d+(\.\d+)?$/), z.number().transform(String)])
    .nullable(),
});
export type PeriodChange = z.output<typeof periodChangeSchema>;

export const financialSummarySchema = z.object({
  generatedAt: generatedAtSchema,
  propertyIds: z.array(uuidSchema),
  period: rangeSchema,
  previousPeriod: rangeSchema.nullable(),
  totals: financialFiguresSchema,
  comparison: z
    .object({
      gross: periodChangeSchema,
      refunded: periodChangeSchema,
      net: periodChangeSchema,
      invoiced: periodChangeSchema,
    })
    .nullable(),
  properties: z.array(
    z.object({
      propertyId: uuidSchema,
      code: z.string(),
      name: z.string(),
      figures: financialFiguresSchema,
    }),
  ),
  methods: z.array(
    z.object({
      method: z.enum(paymentMethodValues),
      revenue: revenueFiguresSchema,
    }),
  ),
});
export type FinancialSummary = z.output<typeof financialSummarySchema>;

export const revenueSeriesSchema = z.object({
  generatedAt: generatedAtSchema,
  propertyIds: z.array(uuidSchema),
  months: z.array(
    z.object({
      month: z.string().regex(/^\d{4}-\d{2}$/),
      revenue: revenueFiguresSchema,
      invoiced: amountSchema,
    }),
  ),
});
export type RevenueSeries = z.output<typeof revenueSeriesSchema>;

export const debtBreakdownSchema = z.object({
  generatedAt: generatedAtSchema,
  propertyIds: z.array(uuidSchema),
  debt: debtFiguresSchema,
  overdue: z.object({
    days1To7: amountSchema,
    days8To30: amountSchema,
    over30Days: amountSchema,
  }),
  topRooms: z.array(
    z.object({
      propertyId: uuidSchema,
      propertyCode: z.string(),
      roomId: uuidSchema,
      roomCode: z.string(),
      outstanding: amountSchema,
      invoiceCount: integerSchema,
    }),
  ),
});
export type DebtBreakdown = z.output<typeof debtBreakdownSchema>;

/** A financial drilldown page also says whether its records changed after the summary. */
const financialPageSchema = <T extends z.ZodType>(item: T) =>
  reportPageSchema(item).extend({ outOfDate: z.boolean() });

export const revenueRowSchema = z.object({
  kind: z.enum(revenueKindValues),
  id: uuidSchema,
  /** The Payment behind the row; null for an invoiced row. */
  paymentId: uuidSchema.nullable(),
  propertyId: uuidSchema,
  propertyCode: z.string(),
  propertyName: z.string(),
  date: dateOnlySchema,
  code: z.string(),
  method: z.enum(paymentMethodValues).nullable(),
  reference: z.string().nullable(),
  counterparty: z.string().nullable(),
  roomCode: z.string().nullable(),
  amount: amountSchema,
});
export type RevenueRow = z.output<typeof revenueRowSchema>;

export const debtRowSchema = z.object({
  invoiceId: uuidSchema,
  code: z.string(),
  propertyId: uuidSchema,
  propertyCode: z.string(),
  propertyName: z.string(),
  contractId: uuidSchema,
  contractCode: z.string(),
  roomId: uuidSchema,
  roomCode: z.string(),
  recipientName: z.string().nullable(),
  month: z.string(),
  dueDate: dateOnlySchema,
  total: amountSchema,
  paid: amountSchema,
  outstanding: amountSchema,
  settlementStatus: z.string(),
  overdue: z.boolean(),
  overdueDays: integerSchema,
});
export type DebtRow = z.output<typeof debtRowSchema>;

export const depositRowSchema = z.object({
  id: uuidSchema,
  propertyId: uuidSchema,
  propertyCode: z.string(),
  propertyName: z.string(),
  contractId: uuidSchema,
  contractCode: z.string(),
  contractStatus: z.string(),
  roomId: uuidSchema,
  roomCode: z.string(),
  collectedOn: dateOnlySchema,
  method: z.enum(paymentMethodValues),
  amount: amountSchema,
  status: z.string(),
});
export type DepositRow = z.output<typeof depositRowSchema>;

export const revenuePageSchema = financialPageSchema(revenueRowSchema);
export const debtPageSchema = financialPageSchema(debtRowSchema);
export const depositPageSchema = financialPageSchema(depositRowSchema);
