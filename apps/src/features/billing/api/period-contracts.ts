import { z } from 'zod';

import {
  integerSchema,
  pageSchema,
  uuidSchema,
  versionSchema,
} from '@/lib/api-contracts';
import { isCalendarDate } from '@/lib/business-date';
import { validationIssue } from '@/lib/i18n/validation-issue';

import { text } from './billing-contracts';
import { pastOrToday, readingInput, utilityValues } from './meter-contracts';

export const periodStatusValues = ['open', 'finalized'] as const;
export type PeriodStatus = (typeof periodStatusValues)[number];

export const rejectionReasonValues = [
  'meter_not_found',
  'meter_not_active',
  'meter_not_in_period',
  'repeated_in_request',
  'already_recorded',
  'date_invalid',
  'value_invalid',
] as const;
export type RejectionReason = (typeof rejectionReasonValues)[number];

const calendarDate = z
  .string()
  .refine(isCalendarDate, validationIssue('billing:enterADate'));

export const periodOpenSchema = z.object({
  startDate: calendarDate.optional(),
});

/** The first period starts on a chosen day that has already come. */
export const periodFirstOpenSchema = z.object({ startDate: pastOrToday });

export const readingsRecordSchema = z.object({
  readings: z
    .array(
      z.object({
        meterId: uuidSchema,
        readingDate: calendarDate,
        value: readingInput,
      }),
    )
    .min(1)
    .max(500),
});

export const readingCorrectSchema = z.object({
  readingDate: calendarDate,
  value: readingInput,
  reason: text(500),
});

export type ReadingRow = z.input<
  typeof readingsRecordSchema
>['readings'][number];
export type ReadingCorrect = z.input<typeof readingCorrectSchema>;

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** An index arrives as a lossless numeric string, so a large value is never rounded. */
const reading = z.union([
  z.string().regex(/^-?\d+$/),
  z.number().refine(Number.isSafeInteger).transform(String),
]);

export const periodSchema = z.object({
  id: uuidSchema,
  propertyId: uuidSchema,
  code: z.string().regex(/^\d{4}-\d{2}$/),
  startDate: dateOnly,
  endDate: dateOnly,
  status: z.enum(periodStatusValues),
  readingWindowStart: dateOnly,
  readingWindowEnd: dateOnly,
  version: versionSchema,
});

export const periodPageSchema = pageSchema(periodSchema);

export const sheetRowSchema = z.object({
  meterId: uuidSchema,
  meterCode: z.string(),
  utility: z.enum(utilityValues),
  unit: z.string(),
  roomId: uuidSchema,
  roomCode: z.string(),
  required: z.boolean(),
  previousReadingDate: dateOnly.nullable(),
  previousValue: reading.nullable(),
  readingId: uuidSchema.nullable(),
  readingDate: dateOnly.nullable(),
  value: reading.nullable(),
  consumption: reading.nullable(),
});

export const readingSheetSchema = z.object({
  period: periodSchema,
  missingCount: integerSchema.pipe(z.number().min(0)),
  rows: z.array(sheetRowSchema),
});

export const readingsResultSchema = z.object({
  recorded: z.array(z.object({ meterId: uuidSchema, readingId: uuidSchema })),
  rejected: z.array(
    z.object({
      meterId: uuidSchema,
      reason: z.enum(rejectionReasonValues),
      message: z.string(),
    }),
  ),
});

export const meterReadingRowSchema = z.object({
  id: uuidSchema,
  meterId: uuidSchema,
  meterCode: z.string(),
  context: z.string(),
  readingDate: dateOnly,
  value: reading,
  status: z.enum(['official', 'superseded']),
  billingPeriodId: uuidSchema.nullable(),
  reason: z.string().nullable(),
  supersededById: uuidSchema.nullable(),
  recordedAt: z.string(),
});

export type Period = z.output<typeof periodSchema>;
export type SheetRow = z.output<typeof sheetRowSchema>;
export type ReadingSheet = z.output<typeof readingSheetSchema>;
export type ReadingsResult = z.output<typeof readingsResultSchema>;
