import { z } from 'zod';

import {
  blank,
  optionalText,
  pageSchema,
  requiredText,
  uuidSchema,
  versionSchema,
} from '@/lib/api-contracts';
import { businessToday, isCalendarDate } from '@/lib/business-date';
import { validationIssue } from '@/lib/i18n/validation-issue';

export const utilityValues = ['electricity', 'water'] as const;
export const meterStatusValues = ['active', 'inactive', 'replaced'] as const;
export const readingContextValues = [
  'initial',
  'periodic',
  'move_in',
  'move_out',
  'replacement_out',
  'replacement_in',
] as const;
export const readingStatusValues = ['official', 'superseded'] as const;

export type Utility = (typeof utilityValues)[number];
export type MeterStatus = (typeof meterStatusValues)[number];
export type ReadingContext = (typeof readingContextValues)[number];

const optionalCode = (max: number) =>
  z.preprocess(
    (value) => (blank(value) ? null : value),
    requiredText(max).nullable(),
  );

/** A day that has already come, in the business calendar. */
export const pastOrToday = z
  .string()
  .refine(isCalendarDate, validationIssue('billing:enterADate'))
  .refine(
    (value) => value <= businessToday(),
    validationIssue('billing:dateCannotBeInTheFuture'),
  );

/** A meter index: a whole number, never negative. */
export const readingInput = z.preprocess(
  (value) =>
    typeof value === 'number'
      ? String(value)
      : typeof value === 'string'
        ? value.trim()
        : value,
  z
    .string()
    .refine(
      (value) => /^\d+$/.test(value),
      validationIssue('billing:enterAWholeReading'),
    )
    .transform(Number)
    .pipe(
      z
        .number()
        .refine(
          Number.isSafeInteger,
          validationIssue('billing:readingIsTooLarge'),
        ),
    ),
);

export const meterCreateSchema = z.object({
  // An empty choice is a missing Room, not a malformed id.
  roomId: z
    .string()
    .refine((value) => value !== '', validationIssue('billing:chooseARoom'))
    .pipe(uuidSchema),
  code: requiredText(32),
  utility: z.enum(utilityValues),
  initialReadingDate: pastOrToday,
  initialReadingValue: readingInput,
  serial: optionalCode(64),
  note: optionalText(500),
});

export const meterUpdateSchema = z.object({
  code: requiredText(32),
  version: versionSchema,
  serial: optionalCode(64),
  note: optionalText(500),
});

export const meterStatusSchema = z.object({
  isActive: z.boolean(),
  reason: requiredText(500),
  version: versionSchema,
});

export const meterReplaceSchema = z.object({
  code: requiredText(32),
  replacementDate: pastOrToday,
  finalReadingValue: readingInput,
  initialReadingValue: readingInput,
  reason: requiredText(500),
  version: versionSchema,
  serial: optionalCode(64),
  note: optionalText(500),
});

export const meterSearchSchema = z.object({
  code: z.string().trim().max(32).optional(),
  serial: z.string().trim().max(64).optional(),
  roomId: uuidSchema.optional(),
  utility: z.enum(utilityValues).optional(),
  status: z.enum(meterStatusValues).optional(),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1).max(100),
});

export type MeterCreate = z.input<typeof meterCreateSchema>;
export type MeterUpdate = z.input<typeof meterUpdateSchema>;
export type MeterReplace = z.input<typeof meterReplaceSchema>;
export type MeterSearch = z.input<typeof meterSearchSchema>;

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** An index arrives as a lossless numeric string, so a large value is never rounded. */
const reading = z.union([
  z.string().regex(/^\d+$/),
  z.number().refine(Number.isSafeInteger).transform(String),
]);

export const meterChangedSchema = z.object({
  id: uuidSchema,
  propertyId: uuidSchema,
  code: z.string(),
  status: z.enum(meterStatusValues),
  version: versionSchema,
});

export const meterSummarySchema = z.object({
  id: uuidSchema,
  code: z.string(),
  serial: z.string().nullable(),
  utility: z.enum(utilityValues),
  unit: z.string(),
  status: z.enum(meterStatusValues),
  roomId: uuidSchema,
  roomCode: z.string(),
  latestReadingDate: dateOnly.nullable(),
  latestReadingValue: reading.nullable(),
  version: versionSchema,
});

export const meterPageSchema = pageSchema(meterSummarySchema);

export const meterReadingSchema = z.object({
  id: uuidSchema,
  context: z.enum(readingContextValues),
  readingDate: dateOnly,
  value: reading,
  status: z.enum(readingStatusValues),
  recordedAt: z.string(),
});

export const meterSchema = z.object({
  id: uuidSchema,
  propertyId: uuidSchema,
  code: z.string(),
  serial: z.string().nullable(),
  note: z.string().nullable(),
  utility: z.enum(utilityValues),
  unit: z.string(),
  status: z.enum(meterStatusValues),
  roomId: uuidSchema,
  roomCode: z.string(),
  replacesMeterId: uuidSchema.nullable(),
  replacedByMeterId: uuidSchema.nullable(),
  readings: z.array(meterReadingSchema),
  version: versionSchema,
});

export type MeterChanged = z.output<typeof meterChangedSchema>;
export type MeterSummary = z.output<typeof meterSummarySchema>;
export type MeterReading = z.output<typeof meterReadingSchema>;
export type Meter = z.output<typeof meterSchema>;
