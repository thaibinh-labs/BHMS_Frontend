import { z } from 'zod';

import {
  amountSchema,
  dateOnlySchema,
  monthSchema,
  optional,
  pageSchema,
  parseContract,
  requiredText,
  uuidSchema,
  versionSchema,
} from '@/lib/api-contracts';
import { validationIssue } from '@/lib/i18n/validation-issue';

export const invoiceStatusValues = ['draft', 'issued', 'cancelled'] as const;
export const settlementStatusValues = [
  'unpaid',
  'partially_paid',
  'paid',
] as const;

export type InvoiceStatus = (typeof invoiceStatusValues)[number];
export type SettlementStatus = (typeof settlementStatusValues)[number];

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

export const parseInvoiceResponse = <S extends z.ZodType>(
  schema: S,
  response: unknown,
): z.output<S> => parseContract(schema, response);
