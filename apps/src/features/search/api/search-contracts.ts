import { z } from 'zod';

import {
  amountSchema,
  dateOnlySchema,
  uuidSchema,
  integerSchema,
} from '@/lib/api-contracts';

export const searchKinds = [
  'room',
  'tenant',
  'contract',
  'invoice',
  'debt',
] as const;
export type SearchKind = (typeof searchKinds)[number];

export const debtStates = ['overdue', 'unpaid', 'partially_paid'] as const;

export const searchTermMin = 2;
export const searchTermMax = 100;

/** The term can be a phone or a document number: it travels in the body, never in a URL. */
export const searchRequestSchema = z.object({
  term: z
    .string()
    .trim()
    .min(searchTermMin)
    .max(searchTermMax)
    // eslint-disable-next-line no-control-regex
    .regex(/^[^\u0000-\u001f\u007f]*$/),
  kinds: z.array(z.enum(searchKinds)).min(1).optional(),
  pageSize: z.number().int().min(1).max(25).optional(),
  debtState: z.enum(debtStates).optional(),
});
export type SearchRequest = z.input<typeof searchRequestSchema>;

const searchItemSchema = z.object({
  kind: z.enum(searchKinds),
  id: uuidSchema,
  propertyId: uuidSchema,
  propertyCode: z.string(),
  code: z.string(),
  title: z.string(),
  roomCode: z.string().nullable(),
  state: z.string().nullable(),
  matchedOn: z.enum(['code', 'name', 'phone', 'documentNumber', 'recipient']),
  isExactMatch: z.boolean(),
  /** Masked by the server unless the caller may read it; shown as it arrives. */
  phone: z.string().nullable(),
  isOverdue: z.boolean().nullable(),
  outstanding: amountSchema.nullable(),
  dueDate: dateOnlySchema.nullable(),
});
export type SearchItem = z.output<typeof searchItemSchema>;

export const searchResponseSchema = z.object({
  generatedAt: z.iso.datetime({ offset: true }),
  groups: z.array(
    z.object({
      kind: z.enum(searchKinds),
      totalCount: integerSchema.pipe(z.number().min(0)),
      items: z.array(searchItemSchema),
    }),
  ),
  deniedKinds: z.array(z.enum(searchKinds)),
  canSearchDocumentNumber: z.boolean(),
});
export type SearchResponse = z.output<typeof searchResponseSchema>;
