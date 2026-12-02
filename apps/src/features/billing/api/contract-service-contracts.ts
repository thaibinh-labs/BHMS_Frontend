import { z } from 'zod';

import { uuidSchema } from '@/lib/api-contracts';

import { monthSchema, text } from './billing-schema';
import {
  chargeTimingValues,
  policyVersionSchema,
  serviceCategoryValues,
} from './service-contracts';

export const assignmentChoiceValues = [
  'series',
  'not_applicable',
  'default',
] as const;
export type AssignmentChoice = (typeof assignmentChoiceValues)[number];

/** `seriesId` goes with the `series` choice only, and is required for it. */
export const assignmentSetSchema = z
  .object({
    serviceId: uuidSchema,
    startMonth: monthSchema,
    choice: z.enum(assignmentChoiceValues),
    reason: text(500),
    seriesId: uuidSchema.nullable(),
  })
  .refine(
    (value) => (value.choice === 'series') === (value.seriesId !== null),
    {
      path: ['seriesId'],
    },
  );

export type AssignmentSet = z.input<typeof assignmentSetSchema>;

export const assignmentSchema = z.object({
  id: uuidSchema,
  serviceId: uuidSchema,
  startMonth: monthSchema,
  choice: z.enum(assignmentChoiceValues),
  seriesId: uuidSchema.nullable(),
  seriesName: z.string().nullable(),
  reason: z.string(),
  createdAt: z.string(),
});

export const resolvedServiceSchema = z.object({
  serviceId: uuidSchema,
  serviceCode: z.string(),
  serviceName: z.string(),
  category: z.enum(serviceCategoryValues),
  source: z.enum(['default', 'assignment']),
  applies: z.boolean(),
  seriesId: uuidSchema.nullable(),
  seriesName: z.string().nullable(),
  timing: z.enum(chargeTimingValues).nullable(),
  version: policyVersionSchema.nullable(),
});

export const contractServicesSchema = z.object({
  month: monthSchema,
  services: z.array(resolvedServiceSchema),
  assignments: z.array(assignmentSchema),
});

export type ResolvedService = z.output<typeof resolvedServiceSchema>;
export type Assignment = z.output<typeof assignmentSchema>;
export type ContractServices = z.output<typeof contractServicesSchema>;
