import { z } from 'zod';

import { uuidSchema } from './api-contracts';

export const hierarchyFilterKeys = {
  q: 'q',
  status: 'status',
  page: 'page',
  pageSize: 'pageSize',
} as const;

export const floorFilterKeys = {
  q: 'structureFloorQ',
  status: 'structureFloorStatus',
  page: 'structureFloorPage',
  pageSize: 'structureFloorPageSize',
} as const;

export const structureBuildingFilterKeys = {
  q: 'structureBuildingQ',
  status: 'structureBuildingStatus',
  page: 'structureBuildingPage',
  pageSize: 'structureBuildingPageSize',
} as const;

export const structureAliases = {
  q: structureBuildingFilterKeys.q,
  status: structureBuildingFilterKeys.status,
  page: structureBuildingFilterKeys.page,
  pageSize: structureBuildingFilterKeys.pageSize,
  floorQ: floorFilterKeys.q,
  floorStatus: floorFilterKeys.status,
  floorPage: floorFilterKeys.page,
  floorPageSize: floorFilterKeys.pageSize,
} as const;

export const structureFilterKeys = [
  'structureBranches',
  'structureBuildingId',
  'structureFloorId',
  'structureIndependentPage',
  'structureIndependentPageSize',
  'structureRoomPage',
  'structureRoomPageSize',
  ...Object.values(structureBuildingFilterKeys),
  ...Object.values(floorFilterKeys),
  ...Object.keys(structureAliases).filter((key) => key.startsWith('floor')),
];

export const workspaceSearchKeys = [
  'tab',
  ...structureFilterKeys,
  ...Object.values(hierarchyFilterKeys),
  'roomQ',
  'roomStatus',
  'roomPage',
  'roomPageSize',
  'roomTypeLabel',
  'roomAvailableOnly',
  'roomIndependentOnly',
  'roomBuildingId',
  'roomFloorId',
  'roomPreviewId',
];

const text = z
  .string()
  .max(100)
  .refine((value) =>
    Array.from(value).every((character) => {
      const code = character.charCodeAt(0);

      return code > 31 && (code < 127 || code > 159);
    }),
  );

const page = z
  .string()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(z.number().int().min(1).max(2147483647));

const size = page.pipe(z.number().max(100));
const status = z.enum(['active', 'inactive']);

const nonEmptyId = uuidSchema.refine(
  (id) => id !== '00000000-0000-0000-0000-000000000000',
);

const branchSchema = z
  .object({
    buildingId: nonEmptyId,
    open: z.boolean(),
    floorId: nonEmptyId.optional(),
    q: text.optional(),
    status: status.optional(),
    page: z.number().int().min(1).max(2147483647).optional(),
    pageSize: z.number().int().min(1).max(100).optional(),
    roomPage: z.number().int().min(1).max(2147483647).optional(),
    roomPageSize: z.number().int().min(1).max(100).optional(),
  })
  .strict();

export type StructureBranch = z.infer<typeof branchSchema>;

const branches = z
  .string()
  .max(64000)
  .transform((value, context) => {
    try {
      const result = z.array(branchSchema).safeParse(JSON.parse(value));
      if (
        result.success &&
        new Set(result.data.map((item) => item.buildingId)).size ===
          result.data.length
      )
        return result.data;
    } catch {
      /* Invalid URL intent is handled by the existing recovery UI. */
    }

    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Invalid Structure branches',
    });

    return z.NEVER;
  });

const structureShape = {
  structureBranches: branches.optional(),
  structureBuildingId: nonEmptyId.optional(),
  structureFloorId: nonEmptyId.optional(),
  structureBuildingQ: text.optional(),
  structureBuildingStatus: status.optional(),
  structureBuildingPage: page.optional(),
  structureBuildingPageSize: size.optional(),
  structureFloorQ: text.optional(),
  structureFloorStatus: status.optional(),
  structureFloorPage: page.optional(),
  structureFloorPageSize: size.optional(),
  structureIndependentPage: page.optional(),
  structureIndependentPageSize: size.optional(),
  structureRoomPage: page.optional(),
  structureRoomPageSize: size.optional(),
};

const structureSchema = z
  .object(structureShape)
  .refine(
    (value) => !value.structureFloorId || Boolean(value.structureBuildingId),
  );

/** Only Property Structure interprets the historical hierarchy aliases. */
export const canonicalStructureSearch = (source: URLSearchParams) => {
  const params = new URLSearchParams(source);
  let valid = true;

  for (const [old, key] of Object.entries(structureAliases)) {
    if (!source.has(old)) continue;
    if (
      source.getAll(old).length !== 1 ||
      (source.has(key) && source.get(key) !== source.get(old))
    )
      valid = false;
    if (!source.has(key)) params.set(key, source.get(old)!);
    params.delete(old);
  }

  return { params, valid };
};

export const parseStructureSearch = (source: URLSearchParams) => {
  const normalized = canonicalStructureSearch(source);
  const result = structureSchema.safeParse(
    Object.fromEntries(normalized.params),
  );

  return {
    ...normalized,
    valid:
      normalized.valid &&
      structureFilterKeys.every((key) => source.getAll(key).length <= 1) &&
      result.success,
    input: result.success ? result.data : {},
  };
};

const workspaceSearchSchema = z.object({
  tab: z.enum(['rooms', 'structure', 'info']).optional(),
  ...structureShape,
  q: text.optional(),
  status: status.optional(),
  page: page.optional(),
  pageSize: size.optional(),
  floorQ: text.optional(),
  floorStatus: status.optional(),
  floorPage: page.optional(),
  floorPageSize: size.optional(),
  roomQ: text.optional(),
  roomTypeLabel: text.optional(),
  roomStatus: z
    .enum(['available', 'inactive', 'occupied', 'pending_move_in'])
    .optional(),
  roomAvailableOnly: z.enum(['true', 'false']).optional(),
  roomIndependentOnly: z.enum(['true', 'false']).optional(),
  roomPage: page.optional(),
  roomPageSize: size.optional(),
  roomBuildingId: nonEmptyId.optional(),
  roomFloorId: nonEmptyId.optional(),
  roomPreviewId: nonEmptyId.optional(),
});

export const parseRoomPreview = (params: URLSearchParams) => {
  const present = params.has('roomPreviewId');
  const id = params.get('roomPreviewId') ?? '';
  const valid =
    !present ||
    (params.getAll('roomPreviewId').length === 1 &&
      nonEmptyId.safeParse(id).success &&
      (!params.has('tab') || params.get('tab') === 'rooms'));

  return { present, valid, id: present && valid ? id : undefined };
};

/** Return navigation validates URL intent, never authority. */
export const validWorkspaceSearch = (params: URLSearchParams) =>
  workspaceSearchKeys.every((key) => params.getAll(key).length <= 1) &&
  parseRoomPreview(params).valid &&
  workspaceSearchSchema.safeParse(Object.fromEntries(params)).success &&
  parseStructureSearch(params).valid &&
  !(
    params.get('roomIndependentOnly') === 'true' &&
    (params.has('roomBuildingId') || params.has('roomFloorId'))
  );
