import { z } from 'zod';

import {
  amountSchema,
  dateOnlySchema,
  integerSchema,
  moneyInput,
  optional,
  pageSchema,
  requiredText,
  uuidSchema,
} from '@/lib/api-contracts';

import { settlementStatusValues } from './invoice-contracts';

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

// Written out: preprocessed fields would otherwise infer as required `unknown`.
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
export type DebtRow = z.output<typeof debtRowSchema>;
export type DebtTotals = z.output<typeof debtTotalsSchema>;
