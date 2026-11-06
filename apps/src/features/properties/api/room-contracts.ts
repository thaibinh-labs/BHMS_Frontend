import { z } from 'zod';

import {
  integerSchema,
  pageSchema,
  parseContract,
  uuidSchema,
  versionSchema,
} from '@/lib/api-contracts';
import { validationIssue } from '@/lib/i18n/validation-issue';
import { normalizeRoomQueryFilters } from '@/lib/room-query-filters';

export const roomIdentifierSchema = uuidSchema.refine(
  (value) => value !== '00000000-0000-0000-0000-000000000000',
  validationIssue('properties:theIdentifierMustNotBeAnEmptyUUID'),
);

const hasNoControls = (value: string) =>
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
    .transform((value) => value.trim())
    .pipe(z.string().min(1).max(max));

export const roomStatusSchema = z.enum([
  'available',
  'pending_move_in',
  'occupied',
  'inactive',
]);

const safeNumericString = z.union([
  z.string(),
  z.number().refine(Number.isSafeInteger).transform(String),
]);

export const roomRentSchema = safeNumericString.refine(
  (value) =>
    /^(0|[1-9]\d*)$/.test(value) && BigInt(value) <= 9223372036854775807n,
  validationIssue('properties:invalidRentAmount'),
);

const decimalString = z.union([
  z.string(),
  z.number().finite().transform(String),
]);

export const roomAreaSchema = decimalString
  .refine((value) => {
    if (!/^(0|[1-9]\d*)(\.\d{1,2})?$/.test(value)) return false;
    const [whole, fraction = ''] = value.split('.');
    const cents = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));

    return cents > 0n && cents <= 9999999999n;
  }, validationIssue('properties:invalidArea'))
  .nullable();

const capacity = integerSchema.pipe(z.number().min(1).max(2147483647));

const location = {
  buildingId: roomIdentifierSchema.nullable(),
  floorId: roomIdentifierSchema.nullable(),
};

const validLocation = (value: {
  buildingId: string | null;
  floorId: string | null;
}) => (value.buildingId === null) === (value.floorId === null);

const details = {
  typeLabel: text(100),
  area: roomAreaSchema,
  currentRentalAmount: roomRentSchema,
  capacity,
  ...location,
};

// Omitted write locations clear the pair; response fields remain required.
const writeDetails = {
  ...details,
  buildingId: location.buildingId.default(null),
  floorId: location.floorId.default(null),
};

export const roomCreateSchema = z
  .object({
    code: text(32),
    ...writeDetails,
    status: z.enum(['available', 'inactive']),
  })
  .refine(validLocation, {
    path: ['floorId'],
    params: {
      validationKey: 'properties:selectBothABuildingAndFloorOrNeither',
    },
  });

export const roomUpdateSchema = z
  .object({ ...writeDetails, version: versionSchema })
  .refine(validLocation, {
    path: ['floorId'],
    params: {
      validationKey: 'properties:selectBothABuildingAndFloorOrNeither',
    },
  });

export const roomLifecycleSchema = z.object({
  reason: text(500),
  version: versionSchema,
});

const base = z.object({
  id: roomIdentifierSchema,
  propertyId: roomIdentifierSchema,
  code: text(32),
  ...details,
  status: roomStatusSchema,
  version: versionSchema,
});

export const roomMutationSchema = base.refine(validLocation);

export const roomReadSchema = base
  .extend({
    propertyCode: z.string(),
    propertyName: z.string(),
    buildingCode: z.string().nullable(),
    buildingName: z.string().nullable(),
    floorCode: z.string().nullable(),
    floorName: z.string().nullable(),
    currentOccupantCount: integerSchema
      .pipe(z.number().min(0).max(2147483647))
      .nullable(),
  })
  .refine(
    (value) =>
      validLocation(value) &&
      (value.buildingId !== null ||
        (value.buildingCode === null && value.buildingName === null)) &&
      (value.floorId !== null ||
        (value.floorCode === null && value.floorName === null)),
  );

export const roomPageSchema = pageSchema(roomReadSchema);

const filterText = (max: number) => z.string().max(max).refine(hasNoControls);

export const roomListInputSchema = z
  .object({
    buildingId: roomIdentifierSchema.optional(),
    floorId: roomIdentifierSchema.optional(),
    typeLabel: filterText(100).optional(),
    status: roomStatusSchema.optional(),
    search: filterText(100).optional(),
    availableOnly: z.boolean().optional(),
    independentOnly: z.boolean().optional(),
    page: integerSchema.pipe(z.number().min(1).max(2147483647)).optional(),
    pageSize: integerSchema.pipe(z.number().min(1).max(100)).optional(),
  })
  .refine(
    (value) =>
      !value.independentOnly ||
      (value.buildingId === undefined && value.floorId === undefined),
    {
      path: ['independentOnly'],
      params: {
        validationKey:
          'properties:independentRoomsCannotBeFilteredTogetherWithABuildingOr',
      },
    },
  )
  .transform(normalizeRoomQueryFilters);

export type RoomRead = z.output<typeof roomReadSchema>;
export type RoomMutationResult = z.output<typeof roomMutationSchema>;
export type RoomCreate = z.output<typeof roomCreateSchema>;
export type RoomUpdate = z.output<typeof roomUpdateSchema>;
export type RoomLifecycle = z.output<typeof roomLifecycleSchema>;
export type RoomListInput = z.output<typeof roomListInputSchema>;

export const parseRoom = <S extends z.ZodTypeAny>(
  schema: S,
  response: unknown,
  expected: {
    id?: string;
    propertyId?: string;
  } = {},
): z.output<S> =>
  parseContract(
    schema.refine((value) =>
      Object.entries(expected).every(
        ([key, id]) => (value as Record<string, unknown>)[key] === id,
      ),
    ),
    response,
  );
