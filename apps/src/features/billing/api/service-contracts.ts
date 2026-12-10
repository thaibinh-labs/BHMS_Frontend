import { z } from 'zod';

import {
  amountSchema,
  blank,
  moneyInput,
  monthSchema,
  optionalText,
  requiredText,
  uuidSchema,
  versionSchema,
} from '@/lib/api-contracts';
import { validationIssue } from '@/lib/i18n/validation-issue';

export const serviceCategoryValues = ['electricity', 'water', 'other'] as const;
export const chargeTimingValues = ['arrears', 'prepaid'] as const;
export const calculationMethodValues = [
  'metered_room',
  'fixed_per_room',
  'fixed_per_person',
  'quantity',
  'included',
  'not_applicable',
] as const;
export const versionStatusValues = ['draft', 'active', 'cancelled'] as const;

export type ServiceCategory = (typeof serviceCategoryValues)[number];
export type ChargeTiming = (typeof chargeTimingValues)[number];
export type CalculationMethod = (typeof calculationMethodValues)[number];
export type VersionStatus = (typeof versionStatusValues)[number];

/** The methods each service and series may use. */
export const methodsFor = (
  category: ServiceCategory,
  timing: ChargeTiming,
): readonly CalculationMethod[] => {
  const fitting: readonly CalculationMethod[] =
    category === 'other'
      ? [
          'fixed_per_room',
          'fixed_per_person',
          'quantity',
          'included',
          'not_applicable',
        ]
      : [
          'metered_room',
          'fixed_per_room',
          'fixed_per_person',
          'included',
          'not_applicable',
        ];

  // A prepaid amount is billed with the rent, so it must be known in advance.
  return timing === 'prepaid'
    ? fitting.filter(
        (method) => method !== 'metered_room' && method !== 'quantity',
      )
    : fitting;
};

/** Which price a method takes: a unit price, a fixed amount, or none. */
export const priceOf = (method: CalculationMethod) =>
  method === 'metered_room' || method === 'quantity'
    ? 'unitPrice'
    : method === 'fixed_per_room' || method === 'fixed_per_person'
      ? 'fixedAmount'
      : null;

export const serviceRenameSchema = z.object({
  name: requiredText(100),
  version: versionSchema,
});

export const seriesCreateSchema = z.object({
  name: requiredText(100),
  timing: z.enum(chargeTimingValues),
});

export const seriesRenameSchema = serviceRenameSchema;

/** The body of publish and make-default. */
export const versionOnlySchema = z.object({ version: versionSchema });

const price = z.preprocess(
  (value) => (blank(value) ? null : value),
  moneyInput.nullable(),
);

const versionFields = {
  startMonth: monthSchema,
  method: z.enum(calculationMethodValues),
  unitPrice: price,
  fixedAmount: price,
  note: optionalText(500),
};

/** Only the price the method takes is sent, and that one is required. */
const withPrice = <T extends z.ZodRawShape>(schema: z.ZodObject<T>) =>
  z.preprocess(
    (value) => {
      if (typeof value !== 'object' || value === null) return value;
      const input = value as Record<string, unknown>;
      const taken = priceOf(input.method as CalculationMethod);

      return {
        ...input,
        unitPrice: taken === 'unitPrice' ? input.unitPrice : null,
        fixedAmount: taken === 'fixedAmount' ? input.fixedAmount : null,
      };
    },
    schema.superRefine((value, context) => {
      const input = value as Record<string, unknown>;
      const taken = priceOf(input.method as CalculationMethod);
      if (taken && input[taken] === null)
        context.addIssue({
          code: 'custom',
          path: [taken],
          ...validationIssue('validation:wholeAmount'),
        });
    }),
  );

export const versionCreateSchema = withPrice(z.object(versionFields));

/** A service, with its first price already applying when one is given. */
export const serviceCreateSchema = z.object({
  code: requiredText(32),
  name: requiredText(100),
  category: z.enum(serviceCategoryValues),
  seriesName: requiredText(100),
  timing: z.enum(chargeTimingValues),
  initialPrice: withPrice(
    z.object({
      startMonth: monthSchema,
      method: z.enum(calculationMethodValues),
      unitPrice: price,
      fixedAmount: price,
    }),
  ).optional(),
});

export const versionUpdateSchema = withPrice(
  z.object({
    ...versionFields,
    version: versionSchema,
    reason: optionalText(500),
  }),
);

export const versionCancelSchema = z.object({
  reason: requiredText(500),
  version: versionSchema,
});

export type ServiceCreate = z.input<typeof serviceCreateSchema>;
export type VersionCreate = z.input<typeof versionCreateSchema>;
export type VersionUpdate = z.input<typeof versionUpdateSchema>;

export const policyVersionSchema = z.object({
  id: uuidSchema,
  startMonth: monthSchema,
  method: z.enum(calculationMethodValues),
  unitPrice: amountSchema.nullable(),
  fixedAmount: amountSchema.nullable(),
  note: z.string().nullable(),
  status: z.enum(versionStatusValues),
  version: versionSchema,
});

export const policySeriesSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  timing: z.enum(chargeTimingValues),
  isDefault: z.boolean(),
  version: versionSchema,
  versions: z.array(policyVersionSchema),
});

export const serviceSchema = z.object({
  id: uuidSchema,
  code: z.string(),
  name: z.string(),
  category: z.enum(serviceCategoryValues),
  version: versionSchema,
  series: z.array(policySeriesSchema),
});

export const serviceListSchema = z.array(serviceSchema);

export const serviceChangedSchema = z.object({
  id: uuidSchema,
  serviceId: uuidSchema,
  version: versionSchema,
});

export type PolicyVersion = z.output<typeof policyVersionSchema>;
export type PolicySeries = z.output<typeof policySeriesSchema>;
export type Service = z.output<typeof serviceSchema>;
export type ServiceChanged = z.output<typeof serviceChangedSchema>;
