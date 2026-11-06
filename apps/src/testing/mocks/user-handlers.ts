import { http, HttpResponse, type JsonBodyType } from 'msw';
import type { z } from 'zod';

import {
  changeOwnPasswordSchema,
  createUserAccountSchema,
  resetUserPasswordSchema,
  updateUserProfileSchema,
  userStatusSchema,
} from '@/features/users/api/users';
import { apiRoutes } from '@/lib/api-routes';
import type { FixtureRole } from '@/lib/session/fixture-actors';

import {
  fixtureActor,
  hasReadableMockAccess,
  mockAccess,
  mockAccounts,
  mockProperties,
  mockRoles,
  operationalKeys,
  readMockAccount,
} from './access-fixtures';

type MockFault = {
  status: number;
  code: string;
  errors?: Record<string, string[]>;
};

const fail = (
  status: number,
  code: string,
  errors?: Record<string, string[]>,
): never => {
  throw { status, code, errors } satisfies MockFault;
};

const validate = (valid: boolean, field: string, message: string) => {
  if (!valid) fail(400, 'validation_failed', { [field]: [message] });
};

const readInput = async <T extends z.ZodTypeAny>(
  request: Request,
  schema: T,
): Promise<z.output<T>> => {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return fail(400, 'validation_failed');
  }

  const result = schema.safeParse(body);

  if (!result.success) {
    const errors: Record<string, string[]> = {};
    for (const issue of result.error.issues)
      errors[issue.path.join('.')] = ['Thông tin chưa hợp lệ.'];

    return fail(400, 'validation_failed', errors);
  }

  return result.data;
};

/** UI simulation only: no Identity store, credential persistence, real audit, or database transaction. */
export const createUserHandlers = (
  authenticate: (request: Request) => FixtureRole | null,
  profileCommitted: (userId: string) => void,
) => {
  const actor = (request: Request, requireOwner = true) => {
    const name = authenticate(request);
    if (!name) return fail(401, 'authentication_required');
    const current = fixtureActor(name);

    if (
      requireOwner &&
      (!current.hasGlobalPropertyAccess ||
        !current.globalCapabilities.includes('access.users.manage'))
    ) {
      return fail(403, 'forbidden');
    }

    return current;
  };

  const target = (id: string, version?: string) => {
    const account = readMockAccount(id);
    if (!account) return fail(404, 'resource_not_found');
    if (version && account.accessVersion !== version)
      return fail(409, 'concurrency_conflict');

    return account;
  };

  const otherAccount = (actorId: string, userId: string) => {
    if (actorId === userId) fail(403, 'forbidden');
  };

  const touch = (id: string, actorId: string) => {
    mockAccess[id].accessVersion = crypto.randomUUID();
    mockAccounts[id].lastModifiedAtUtc = new Date().toISOString();
    mockAccounts[id].lastModifiedByUserId = actorId;
  };

  // Deterministic synthetic policy, not a claim about deployed Identity options.
  const password = (value: string, field: string) =>
    validate(
      value.length >= 8,
      field,
      'Mật khẩu mô phỏng cần ít nhất 8 ký tự.',
    );

  const handle =
    (
      callback: (
        request: Request,
        params: Record<string, string | readonly string[]>,
      ) => Response | Promise<Response>,
    ) =>
    async ({
      request,
      params,
    }: {
      request: Request;
      params: Record<string, string | readonly string[]>;
    }) => {
      try {
        return await callback(request, params);
      } catch (error) {
        const fault = error as MockFault;

        return HttpResponse.json(
          {
            title: 'Yêu cầu không thể hoàn tất.',
            status: fault.status ?? 500,
            code: fault.code ?? 'unexpected_error',
            errors: fault.errors,
            traceId: 'mock-reference',
          },
          {
            status: fault.status ?? 500,
            headers: { 'Content-Type': 'application/problem+json' },
          },
        );
      }
    };

  const document = (id: string) =>
    HttpResponse.json(target(id) as JsonBodyType);

  const status = (active: boolean) =>
    handle(async (request, params) => {
      const current = actor(request);
      const id = String(params.userId);
      otherAccount(current.id, id);
      const input = await readInput(request, userStatusSchema);
      const account = target(id, input.accessVersion);
      if (account.isActive === active) return document(id);

      if (!active && account.isGlobalOwner) {
        const activeOwners = Object.values(mockAccess).filter(
          (access) =>
            access.isGlobalOwner && mockAccounts[access.userId].isActive,
        );
        if (activeOwners.length <= 1) return fail(409, 'lifecycle_conflict');
      }

      if (active && !hasReadableMockAccess(id))
        return fail(409, 'lifecycle_conflict');
      mockAccounts[id].isActive = active;
      touch(id, current.id);

      return document(id);
    });

  return [
    http.get(
      `*${apiRoutes.users.detail(':userId')}`,
      handle((request, params) => {
        actor(request);

        return document(String(params.userId));
      }),
    ),
    http.post(
      `*${apiRoutes.users.collection}`,
      handle(async (request) => {
        const current = actor(request);
        const input = await readInput(request, createUserAccountSchema);
        const { profile, credentials, access } = input;
        password(credentials.initialPassword, 'credentials.initialPassword');

        if (
          Object.values(mockAccounts).some(
            (account) =>
              account.loginIdentifier.toLowerCase() ===
              profile.loginIdentifier.toLowerCase(),
          )
        ) {
          return fail(409, 'duplicate_resource');
        }

        validate(
          access.isGlobalOwner
            ? access.assignments.length === 0
            : access.assignments.length > 0,
          'access.assignments',
          'Chọn quyền truy cập ban đầu hợp lệ.',
        );
        validate(
          new Set(access.assignments.map((assignment) => assignment.propertyId))
            .size === access.assignments.length,
          'access.assignments',
          'Khu trọ không được trùng.',
        );

        for (const assignment of access.assignments) {
          const property = mockProperties.find(
            (item) => item.id === assignment.propertyId,
          );
          if (!property) return fail(404, 'resource_not_found');
          validate(
            property.status === 'active',
            'propertyId',
            'Khu trọ mới được gán phải hoạt động.',
          );
          const role = mockRoles.find((item) => item.id === assignment.roleId);
          if (!role) return fail(404, 'resource_not_found');
          validate(
            role.isActive &&
              !role.isProtected &&
              (role.propertyId === null ||
                role.propertyId === assignment.propertyId),
            'roleId',
            'Vai trò không hợp lệ tại khu trọ này.',
          );
          validate(
            [...role.capabilities, ...assignment.extraCapabilities].every(
              (key) => operationalKeys.includes(key),
            ),
            'extraCapabilities',
            'Quyền không hợp lệ.',
          );
          validate(
            new Set(assignment.extraCapabilities).size ===
              assignment.extraCapabilities.length,
            'extraCapabilities',
            'Quyền không được trùng.',
          );
          validate(
            [...role.capabilities, ...assignment.extraCapabilities].includes(
              'property.read',
            ),
            'roleId',
            'Thành viên phải có property.read.',
          );
        }

        // Commit only after validating every assignment; secrets and reason are never stored.
        const id = crypto.randomUUID();
        const now = new Date().toISOString();
        mockAccounts[id] = {
          id,
          ...profile,
          isActive: true,
          createdAtUtc: now,
          createdByUserId: current.id,
          lastModifiedAtUtc: now,
          lastModifiedByUserId: current.id,
        };
        mockAccess[id] = {
          userId: id,
          accessVersion: crypto.randomUUID(),
          ...access,
        };

        return HttpResponse.json(target(id), {
          status: 201,
          headers: { Location: apiRoutes.users.detail(id) },
        });
      }),
    ),
    http.put(
      `*${apiRoutes.users.detail(':userId')}`,
      handle(async (request, params) => {
        const current = actor(request);
        const id = String(params.userId);
        const input = await readInput(request, updateUserProfileSchema);
        target(id, input.accessVersion);
        mockAccounts[id].displayName = input.displayName;
        touch(id, current.id);
        // Profile revisions change without revoking the current mock session.
        profileCommitted(id);

        return document(id);
      }),
    ),
    http.post(`*${apiRoutes.users.deactivate(':userId')}`, status(false)),
    http.post(`*${apiRoutes.users.reactivate(':userId')}`, status(true)),
    http.post(
      `*${apiRoutes.users.resetPassword(':userId')}`,
      handle(async (request, params) => {
        const current = actor(request);
        const id = String(params.userId);
        otherAccount(current.id, id);
        const input = await readInput(request, resetUserPasswordSchema);
        target(id, input.accessVersion);
        password(input.newPassword, 'newPassword');
        touch(id, current.id);

        return document(id);
      }),
    ),
    http.post(
      `*${apiRoutes.session.changePassword}`,
      handle(async (request) => {
        const current = actor(request, false);
        const input = await readInput(request, changeOwnPasswordSchema);
        target(current.id, input.accessVersion);
        validate(
          input.currentPassword === 'demo',
          'currentPassword',
          'Mật khẩu hiện tại không đúng.',
        );
        password(input.newPassword, 'newPassword');
        touch(current.id, current.id);

        return new HttpResponse(null, { status: 204 });
      }),
    ),
  ];
};
