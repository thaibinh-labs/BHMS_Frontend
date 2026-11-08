import { z } from 'zod';

import {
  integerSchema,
  pageSchema,
  parseContract,
  uuidSchema,
  versionSchema,
} from '@/lib/api-contracts';
import { validationIssue } from '@/lib/i18n/validation-issue';

import { propertySchema } from './property-contracts';

const hasNoControls = (value: string | null) =>
  value === null ||
  Array.from(value).every((character) => {
    const code = character.charCodeAt(0);

    return code > 31 && (code < 127 || code > 159);
  });

const text = (max: number) =>
  z
    .string()
    .refine(
      hasNoControls,
      validationIssue('properties:controlCharactersAreNotAllowed'),
    )
    .pipe(z.string().trim().min(1).max(max));

const optionalText = (max: number) =>
  z
    .string()
    .nullable()
    .refine(
      hasNoControls,
      validationIssue('properties:controlCharactersAreNotAllowed'),
    )
    .transform((value) => value?.trim() || null)
    .pipe(text(max).nullable());

const displayOrder = integerSchema
  .pipe(z.number().min(0).max(2147483647))
  .nullable();

export const propertyCreateSchema = z.object({
  code: text(32),
  name: text(200),
  address: optionalText(500),
  description: optionalText(2000),
});

export const propertyUpdateSchema = propertyCreateSchema
  .omit({ code: true })
  .extend({ version: versionSchema });

export const hierarchyLifecycleSchema = z.object({
  reason: text(500),
  version: versionSchema,
});

export const buildingCreateSchema = propertyCreateSchema.pick({
  code: true,
  name: true,
});

export const buildingUpdateSchema = buildingCreateSchema
  .omit({ code: true })
  .extend({ version: versionSchema });

export const floorCreateSchema = buildingCreateSchema.extend({ displayOrder });

export const floorUpdateSchema = floorCreateSchema
  .omit({ code: true })
  .extend({ version: versionSchema });

export const propertyStatusSchema = propertySchema.pick({
  id: true,
  code: true,
  status: true,
  version: true,
});

export const buildingSchema = propertySchema
  .omit({ address: true, description: true })
  .extend({ propertyId: uuidSchema });

export const floorSchema = buildingSchema.extend({
  buildingId: uuidSchema,
  displayOrder,
});

export const buildingPageSchema = pageSchema(buildingSchema);
export const floorPageSchema = pageSchema(floorSchema);

export type PropertyCreate = z.output<typeof propertyCreateSchema>;
export type PropertyUpdate = z.output<typeof propertyUpdateSchema>;
export type HierarchyLifecycle = z.output<typeof hierarchyLifecycleSchema>;
export type Building = z.output<typeof buildingSchema>;
export type Floor = z.output<typeof floorSchema>;

export type { HierarchyListInput } from '@/lib/api-contracts';

/** Response identity is part of the contract, not just its structural shape. */
export const parseHierarchy = <Schema extends z.ZodTypeAny>(
  schema: Schema,
  response: unknown,
  expected: {
    id?: string;
    propertyId?: string;
    buildingId?: string;
  } = {},
): z.output<Schema> => {
  const identitySchema = schema.refine((value) =>
    Object.entries(expected).every(
      ([key, id]) => (value as Record<string, unknown>)[key] === id,
    ),
  );

  return parseContract(identitySchema, response);
};
