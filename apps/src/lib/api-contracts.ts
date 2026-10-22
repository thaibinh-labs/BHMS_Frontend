import { z } from 'zod';

export const uuidSchema = z.string().uuid();
export const integerSchema = z
  .union([z.number(), z.string().regex(/^-?\d+$/)])
  .transform(Number)
  .pipe(z.number().int().safe());
export const versionSchema = integerSchema.pipe(
  z.number().min(1).max(4294967295),
);

export const propertySchema = z.object({
  id: uuidSchema,
  code: z.string(),
  name: z.string(),
  address: z.string().nullable(),
  description: z.string().nullable(),
  status: z.enum(['active', 'inactive']),
  version: versionSchema,
});
export const pageSchema = <T extends z.ZodTypeAny>(item: T) =>
  z.object({
    items: z.array(item),
    totalCount: integerSchema.pipe(z.number().min(0)),
    page: integerSchema.pipe(z.number().min(1)),
    pageSize: integerSchema.pipe(z.number().min(1).max(100)),
  });
export const propertyPageSchema = pageSchema(propertySchema);
export const propertyAccessSchema = z.object({
  propertyId: uuidSchema,
  roleId: uuidSchema.nullable(),
  roleName: z.string().nullable(),
  roleCapabilities: z.array(z.string()),
  extraCapabilities: z.array(z.string()),
  effectiveCapabilities: z.array(z.string()),
  accessVersion: uuidSchema,
  hasGlobalAccess: z.boolean(),
});
export const assignmentSchema = z.object({
  propertyId: uuidSchema,
  roleId: uuidSchema,
  extraCapabilities: z.array(z.string()),
});
export const userAccessSchema = z.object({
  userId: uuidSchema,
  accessVersion: uuidSchema,
  isGlobalOwner: z.boolean(),
  assignments: z.array(assignmentSchema),
});
export const accessUserSchema = z.object({
  id: uuidSchema,
  displayName: z.string(),
  isActive: z.boolean(),
  isGlobalOwner: z.boolean(),
});
export const accessPageSchema = pageSchema(accessUserSchema);
export const roleSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  propertyId: uuidSchema.nullable(),
  isActive: z.boolean(),
  isProtected: z.boolean(),
  version: uuidSchema,
  capabilities: z.array(z.string()),
});
export const rolesSchema = z.array(roleSchema);
export const capabilitySchema = z.object({
  key: z.string(),
  module: z.string(),
  action: z.string(),
  propertyEligible: z.boolean(),
});
export const capabilitiesSchema = z.array(capabilitySchema);

export type Property = z.infer<typeof propertySchema>;
export type PropertyPage = z.infer<typeof propertyPageSchema>;
export type PropertyAccess = z.infer<typeof propertyAccessSchema>;
export type Assignment = z.infer<typeof assignmentSchema>;
export type UserAccess = z.infer<typeof userAccessSchema>;
export type AccessUser = z.infer<typeof accessUserSchema>;
export type AccessPage = z.infer<typeof accessPageSchema>;
export type AccessRole = z.infer<typeof roleSchema>;
export type Capability = z.infer<typeof capabilitySchema>;
export type UserAccessWrite = Omit<UserAccess, 'userId'>;
export type MemberAccessWrite = {
  accessVersion: string;
  roleId: string | null;
  extraCapabilities: string[];
};
export type RoleWrite = {
  version: string;
  isActive: boolean;
  capabilities: string[];
};
export type RoleCreate = { name: string; capabilities: string[] };
export type ListInput = { search?: string; page?: number; pageSize?: number };
export type HierarchyListInput = ListInput & { status?: 'active' | 'inactive' };

export const parseContract = <Schema extends z.ZodTypeAny>(
  schema: Schema,
  response: unknown,
): z.output<Schema> => {
  const result = schema.safeParse(response);
  if (!result.success) {
    // Do not attach the response: it may contain private account information.
    throw {
      kind: 'unexpected',
      status: null,
      code: 'invalid_response',
      title: 'Dữ liệu phản hồi không hợp lệ',
      fieldErrors: {},
    };
  }
  return result.data;
};
