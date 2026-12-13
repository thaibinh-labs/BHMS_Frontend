import { z } from 'zod';

import { dateOnlySchema, integerSchema, uuidSchema } from '@/lib/api-contracts';

/** The Properties a report can name at once; the backend refuses more. */
export const maxReportProperties = 50;

export const roomStatusValues = [
  'available',
  'pending_move_in',
  'occupied',
  'inactive',
] as const;
export type RoomStatus = (typeof roomStatusValues)[number];

const propertyIds = z.array(uuidSchema).max(maxReportProperties).optional();
const paging = {
  page: z.number().int().min(1).optional(),
  pageSize: z.number().int().min(1).max(100).optional(),
};

export const operationalSummaryRequestSchema = z.object({ propertyIds });

export const operationalRoomsRequestSchema = z.object({
  propertyIds,
  buildingId: uuidSchema.optional(),
  floorId: uuidSchema.optional(),
  typeLabel: z.string().min(1).optional(),
  status: z.enum(roomStatusValues).optional(),
  ...paging,
});

export const operationalContractsRequestSchema = z
  .object({
    propertyIds,
    roomId: uuidSchema.optional(),
    startFrom: dateOnlySchema.optional(),
    startTo: dateOnlySchema.optional(),
    endingSoon: z.boolean().optional(),
    ...paging,
  })
  .refine(
    ({ startFrom, startTo }) => !startFrom || !startTo || startTo >= startFrom,
    { path: ['startTo'] },
  );

export const operationalOccupantsRequestSchema = z.object({
  propertyIds,
  roomId: uuidSchema.optional(),
  ...paging,
});

export type OperationalSummaryRequest = z.input<
  typeof operationalSummaryRequestSchema
>;
export type OperationalRoomsRequest = z.input<
  typeof operationalRoomsRequestSchema
>;
export type OperationalContractsRequest = z.input<
  typeof operationalContractsRequestSchema
>;
export type OperationalOccupantsRequest = z.input<
  typeof operationalOccupantsRequestSchema
>;

/** The instant of the read-only snapshot a response was taken from. */
export const generatedAtSchema = z.iso.datetime({ offset: true });

/** A percentage with up to two decimals. It arrives as text; the browser never recomputes it. */
const rateSchema = z.union([
  z.string().regex(/^\d+(\.\d+)?$/),
  z.number().nonnegative().transform(String),
]);

export const operationalFiguresSchema = z.object({
  totalRooms: integerSchema,
  rentableRooms: integerSchema,
  availableRooms: integerSchema,
  occupiedRooms: integerSchema,
  pendingMoveInRooms: integerSchema,
  inactiveRooms: integerSchema,
  occupancyRate: rateSchema,
  activeContracts: integerSchema,
  contractsEndingSoon: integerSchema,
  currentOccupants: integerSchema,
});
export type OperationalFigures = z.output<typeof operationalFiguresSchema>;

export const operationalSummarySchema = z.object({
  generatedAt: generatedAtSchema,
  propertyIds: z.array(uuidSchema),
  totals: operationalFiguresSchema,
  properties: z.array(
    z.object({
      propertyId: uuidSchema,
      code: z.string(),
      name: z.string(),
      figures: operationalFiguresSchema,
    }),
  ),
});
export type OperationalSummary = z.output<typeof operationalSummarySchema>;

export const reportPageSchema = <T extends z.ZodType>(item: T) =>
  z.object({
    generatedAt: generatedAtSchema,
    propertyIds: z.array(uuidSchema),
    items: z.array(item),
    totalCount: integerSchema.pipe(z.number().min(0)),
    page: integerSchema.pipe(z.number().min(1)),
    pageSize: integerSchema.pipe(z.number().min(1).max(100)),
  });

export const operationalRoomRowSchema = z.object({
  id: uuidSchema,
  propertyId: uuidSchema,
  propertyCode: z.string(),
  propertyName: z.string(),
  code: z.string(),
  buildingCode: z.string().nullable(),
  buildingName: z.string().nullable(),
  floorCode: z.string().nullable(),
  floorName: z.string().nullable(),
  typeLabel: z.string(),
  capacity: integerSchema,
  status: z.enum(roomStatusValues),
  currentOccupantCount: integerSchema,
});

/** `holderName` is null where the caller cannot manage Contracts. */
export const operationalContractRowSchema = z.object({
  id: uuidSchema,
  propertyId: uuidSchema,
  propertyCode: z.string(),
  propertyName: z.string(),
  code: z.string(),
  roomId: uuidSchema,
  roomCode: z.string(),
  holderName: z.string().nullable(),
  startDate: dateOnlySchema,
  plannedEndDate: dateOnlySchema.nullable(),
  status: z.string(),
});

/** `tenantName` and `tenantPhone` are null where the caller cannot read Tenants. */
export const operationalOccupantRowSchema = z.object({
  id: uuidSchema,
  propertyId: uuidSchema,
  propertyCode: z.string(),
  propertyName: z.string(),
  tenantId: uuidSchema,
  tenantName: z.string().nullable(),
  tenantPhone: z.string().nullable(),
  roomId: uuidSchema,
  roomCode: z.string(),
  contractId: uuidSchema,
  contractCode: z.string(),
  startDate: dateOnlySchema,
});

export const operationalRoomsPageSchema = reportPageSchema(
  operationalRoomRowSchema,
);
export const operationalContractsPageSchema = reportPageSchema(
  operationalContractRowSchema,
);
export const operationalOccupantsPageSchema = reportPageSchema(
  operationalOccupantRowSchema,
);

export type OperationalRoomRow = z.output<typeof operationalRoomRowSchema>;
export type OperationalContractRow = z.output<
  typeof operationalContractRowSchema
>;
export type OperationalOccupantRow = z.output<
  typeof operationalOccupantRowSchema
>;
