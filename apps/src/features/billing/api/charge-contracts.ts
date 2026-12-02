import { z } from 'zod';

import { integerSchema, uuidSchema, versionSchema } from '@/lib/api-contracts';

import { text } from './billing-schema';
import { readingInput } from './meter-contracts';
import { periodStatusValues } from './period-contracts';
import { calculationMethodValues } from './service-contracts';

export const blockerCodeValues = [
  'no_version',
  'no_meter',
  'missing_reading',
] as const;
export type BlockerCode = (typeof blockerCodeValues)[number];

export const usageRecordSchema = z.object({
  contractId: uuidSchema,
  serviceId: uuidSchema,
  quantity: readingInput,
});

export const usageCorrectSchema = z.object({
  quantity: readingInput,
  reason: text(500),
});

export const periodFinalizeSchema = z.object({ version: versionSchema });

/** Money and quantities arrive as lossless numeric strings, so nothing is rounded. */
const whole = z.union([
  z.string().regex(/^-?\d+$/),
  z.number().refine(Number.isSafeInteger).transform(String),
]);

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const chargeSegmentSchema = z.object({
  meterId: uuidSchema,
  fromReadingId: uuidSchema,
  toReadingId: uuidSchema,
  fromValue: whole,
  toValue: whole,
  units: whole,
});

export const chargeLineSchema = z.object({
  serviceId: uuidSchema,
  serviceCode: z.string(),
  seriesId: uuidSchema,
  versionId: uuidSchema,
  method: z.enum(calculationMethodValues),
  quantity: whole,
  unitPrice: whole.nullable(),
  fixedAmount: whole.nullable(),
  amount: whole,
  chargeableDays: integerSchema,
  daysInMonth: integerSchema,
  occupantDays: integerSchema,
  segments: z.array(chargeSegmentSchema),
});

export const contractChargesSchema = z.object({
  contractId: uuidSchema,
  contractCode: z.string(),
  roomId: uuidSchema,
  roomCode: z.string(),
  actualEndDate: dateOnly.nullable(),
  finalized: z.boolean(),
  total: whole,
  charges: z.array(chargeLineSchema),
  blockers: z.array(
    z.object({
      serviceId: uuidSchema,
      serviceCode: z.string(),
      code: z.enum(blockerCodeValues),
    }),
  ),
  usages: z.array(
    z.object({ id: uuidSchema, serviceId: uuidSchema, quantity: whole }),
  ),
});

export const periodChargesSchema = z.object({
  billingPeriodId: uuidSchema,
  code: z.string(),
  status: z.enum(periodStatusValues),
  blockerCount: integerSchema,
  total: whole,
  contracts: z.array(contractChargesSchema),
});

export const serviceUsageSchema = z.object({
  id: uuidSchema,
  contractId: uuidSchema,
  serviceId: uuidSchema,
  quantity: whole,
  status: z.enum(['official', 'superseded']),
  reason: z.string().nullable(),
});

export type ChargeLine = z.output<typeof chargeLineSchema>;
export type ContractCharges = z.output<typeof contractChargesSchema>;
export type PeriodCharges = z.output<typeof periodChargesSchema>;
