import { z } from 'zod';

import { api } from '@/lib/api-client';
import {
  pageSchema,
  parseContract,
  uuidSchema,
  type ListInput,
} from '@/lib/api-contracts';
import { apiRoutes } from '@/lib/api-routes';
import { sendCreate } from '@/lib/idempotency';
import {
  emailAddressPattern,
  hasNoControlCharacters,
} from '@/lib/validation-rules';

const accountText = (max: number) =>
  z
    .string()
    .refine((value) => hasNoControlCharacters(value))
    .pipe(z.string().trim().min(1).max(max));

const reasonSchema = accountText(500);
const passwordSchema = z.string().min(1); // Identity owns strength policy. Never trim.

/** The fixed roles a Property member can hold; Owner is global and never assigned. */
export const propertyRoles = ['Manager', 'CashierAccountant'] as const;
export const propertyRoleSchema = z.enum(propertyRoles);

export const assignmentSchema = z.object({
  propertyId: uuidSchema,
  role: propertyRoleSchema,
});

export const roleSchema = z.object({
  name: propertyRoleSchema,
  capabilities: z.array(z.string()),
});

export const userSummarySchema = z.object({
  id: uuidSchema,
  displayName: z.string(),
  isActive: z.boolean(),
  isGlobalOwner: z.boolean(),
});

export const userPageSchema = pageSchema(userSummarySchema);

export const userAccessSchema = z.object({
  accessVersion: uuidSchema,
  isGlobalOwner: z.boolean(),
  assignments: z.array(assignmentSchema),
});

export const userAccountSchema = z.object({
  id: uuidSchema,
  loginIdentifier: z.string(),
  displayName: z.string(),
  isActive: z.boolean(),
  isGlobalOwner: z.boolean(),
  accessVersion: uuidSchema,
  assignments: z.array(assignmentSchema),
  createdAtUtc: z.string().datetime({ offset: true }).nullable(),
  createdByUserId: uuidSchema.nullable(),
  lastModifiedAtUtc: z.string().datetime({ offset: true }).nullable(),
  lastModifiedByUserId: uuidSchema.nullable(),
});

export const createUserAccountSchema = z.object({
  profile: z.object({
    loginIdentifier: accountText(256).pipe(
      z.string().regex(emailAddressPattern),
    ),
    displayName: accountText(200),
  }),
  credentials: z.object({ initialPassword: passwordSchema }),
  access: z.object({
    isGlobalOwner: z.boolean(),
    assignments: z.array(assignmentSchema),
  }),
  reason: reasonSchema,
});

export const updateUserProfileSchema = z.object({
  accessVersion: uuidSchema,
  displayName: accountText(200),
  reason: reasonSchema,
});

export const userStatusSchema = z.object({
  accessVersion: uuidSchema,
  reason: reasonSchema,
});

export const resetUserPasswordSchema = userStatusSchema.extend({
  newPassword: passwordSchema,
});

export const changeOwnPasswordSchema = z.object({
  accessVersion: uuidSchema,
  currentPassword: passwordSchema,
  newPassword: passwordSchema,
});

export type PropertyRole = z.infer<typeof propertyRoleSchema>;
export type Assignment = z.infer<typeof assignmentSchema>;
export type Role = z.infer<typeof roleSchema>;
export type UserSummary = z.infer<typeof userSummarySchema>;
export type UserPage = z.infer<typeof userPageSchema>;
export type UserListInput = ListInput & { propertyId?: string };
export type UserAccessWrite = z.infer<typeof userAccessSchema>;
export type UserAccount = z.infer<typeof userAccountSchema>;
export type CreateUserAccount = z.infer<typeof createUserAccountSchema>;
export type UpdateUserProfile = z.infer<typeof updateUserProfileSchema>;
export type UserStatusWrite = z.infer<typeof userStatusSchema>;
export type ResetUserPassword = z.infer<typeof resetUserPasswordSchema>;
export type ChangeOwnPassword = z.infer<typeof changeOwnPasswordSchema>;

// Commands are transient API calls. Consumers must not persist credential inputs.
export const usersApi = {
  list: async (input: UserListInput, signal?: AbortSignal) =>
    parseContract(
      userPageSchema,
      await api.get<unknown>(apiRoutes.users.collection, {
        params: input,
        signal,
      }),
    ),
  roles: async (signal?: AbortSignal) =>
    parseContract(
      z.array(roleSchema),
      await api.get<unknown>(apiRoutes.roles, { signal }),
    ),
  /** Owner only: replaces the Owner flag and every Property assignment. */
  replaceAccess: async (id: string, input: UserAccessWrite) =>
    parseContract(
      userAccountSchema,
      await api.put<unknown>(
        apiRoutes.users.access(id),
        userAccessSchema.parse(input),
      ),
    ),
  detail: async (id: string, signal?: AbortSignal) =>
    parseContract(
      userAccountSchema,
      await api.get<unknown>(apiRoutes.users.detail(id), { signal }),
    ),
  create: async (input: CreateUserAccount) =>
    parseContract(
      userAccountSchema,
      await sendCreate(apiRoutes.users.collection, input),
    ),
  update: async (id: string, input: UpdateUserProfile) =>
    parseContract(
      userAccountSchema,
      await api.put<unknown>(apiRoutes.users.detail(id), input),
    ),
  setStatus: async (id: string, isActive: boolean, input: UserStatusWrite) =>
    parseContract(
      userAccountSchema,
      await api.put<unknown>(apiRoutes.users.status(id), {
        isActive,
        ...input,
      }),
    ),
  resetPassword: async (id: string, input: ResetUserPassword) =>
    parseContract(
      userAccountSchema,
      await api.post<unknown>(apiRoutes.users.resetPassword(id), input),
    ),
  changePassword: async (input: ChangeOwnPassword): Promise<void> => {
    // 204 has no document to parse and does not return replacement credentials.
    await api.post<void>(apiRoutes.session.changePassword, input);
  },
};
