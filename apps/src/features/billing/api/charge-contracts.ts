import { z } from 'zod';

import {
  dateOnlySchema,
  integerSchema,
  requiredText,
  signedAmountSchema,
  uuidSchema,
  versionSchema,
} from '@/lib/api-contracts';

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
  reason: requiredText(500),
});

export const periodFinalizeSchema = z.object({ version: versionSchema });

export const chargeSegmentSchema = z.object({
  meterId: uuidSchema,
  fromReadingId: uuidSchema,
  toReadingId: uuidSchema,
  fromValue: signedAmountSchema,
  toValue: signedAmountSchema,
  units: signedAmountSchema,
});

export const chargeLineSchema = z.object({
  serviceId: uuidSchema,
  serviceCode: z.string(),
  seriesId: uuidSchema,
  versionId: uuidSchema,
  method: z.enum(calculationMethodValues),
  quantity: signedAmountSchema,
  unitPrice: signedAmountSchema.nullable(),
  fixedAmount: signedAmountSchema.nullable(),
  amount: signedAmountSchema,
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
  actualEndDate: dateOnlySchema.nullable(),
  finalized: z.boolean(),
  total: signedAmountSchema,
  charges: z.array(chargeLineSchema),
  blockers: z.array(
    z.object({
      serviceId: uuidSchema,
      serviceCode: z.string(),
      code: z.enum(blockerCodeValues),
    }),
  ),
  usages: z.array(
    z.object({
      id: uuidSchema,
      serviceId: uuidSchema,
      quantity: signedAmountSchema,
    }),
  ),
});

export const periodChargesSchema = z.object({
  billingPeriodId: uuidSchema,
  code: z.string(),
  status: z.enum(periodStatusValues),
  blockerCount: integerSchema,
  total: signedAmountSchema,
  contracts: z.array(contractChargesSchema),
});

export const serviceUsageSchema = z.object({
  id: uuidSchema,
  contractId: uuidSchema,
  serviceId: uuidSchema,
  quantity: signedAmountSchema,
  status: z.enum(['official', 'superseded']),
  reason: z.string().nullable(),
});

export type ChargeLine = z.output<typeof chargeLineSchema>;
export type ContractCharges = z.output<typeof contractChargesSchema>;
export type PeriodCharges = z.output<typeof periodChargesSchema>;
