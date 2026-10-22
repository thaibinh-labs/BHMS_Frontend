import { z } from 'zod';

import { assignmentSchema } from '@/features/access/onboarding-contracts';
import { accessPageSchema } from '@/features/access/user-directory';
import { api } from '@/lib/api-client';
import {
  type ListInput,
  parseContract,
  uuidSchema,
} from '@/lib/api-contracts';
import { apiRoutes } from '@/lib/api-routes';

const accountText = (max: number) =>
  z
    .string()
    .refine(
      (value) =>
        !Array.from(value).some((character) => {
          const code = character.charCodeAt(0);
          return code <= 31 || (code >= 127 && code <= 159);
        }),
    )
    .pipe(z.string().trim().min(1).max(max));
const reasonSchema = accountText(500);
const passwordSchema = z.string().min(1); // Identity owns strength policy. Never trim.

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
    loginIdentifier: accountText(256).pipe(z.string().email()),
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

export type UserAccount = z.infer<typeof userAccountSchema>;
export type CreateUserAccount = z.infer<typeof createUserAccountSchema>;
export type UpdateUserProfile = z.infer<typeof updateUserProfileSchema>;
export type UserStatusWrite = z.infer<typeof userStatusSchema>;
export type ResetUserPassword = z.infer<typeof resetUserPasswordSchema>;
export type ChangeOwnPassword = z.infer<typeof changeOwnPasswordSchema>;

// Commands are transient API calls. Consumers must not persist credential inputs.
export const usersApi = {
  list: async (input: ListInput, signal?: AbortSignal) =>
    parseContract(
      accessPageSchema,
      await api.get<unknown>(apiRoutes.users.collection, {
        params: input,
        signal,
      }),
    ),
  detail: async (id: string, signal?: AbortSignal) =>
    parseContract(
      userAccountSchema,
      await api.get<unknown>(apiRoutes.users.detail(id), { signal }),
    ),
  create: async (input: CreateUserAccount) =>
    parseContract(
      userAccountSchema,
      await api.post<unknown>(apiRoutes.users.collection, input),
    ),
  update: async (id: string, input: UpdateUserProfile) =>
    parseContract(
      userAccountSchema,
      await api.put<unknown>(apiRoutes.users.detail(id), input),
    ),
  deactivate: async (id: string, input: UserStatusWrite) =>
    parseContract(
      userAccountSchema,
      await api.post<unknown>(apiRoutes.users.deactivate(id), input),
    ),
  reactivate: async (id: string, input: UserStatusWrite) =>
    parseContract(
      userAccountSchema,
      await api.post<unknown>(apiRoutes.users.reactivate(id), input),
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
