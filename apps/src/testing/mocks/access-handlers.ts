import { http, HttpResponse, type JsonBodyType } from 'msw';

import {
  assignmentSchema,
  type MemberAccessWrite,
  type RoleCreate,
  type RoleWrite,
  type UserAccessWrite,
} from '@/features/access/api/access-contracts';
import { localCapabilityMetadata } from '@/features/access/lib/access-policy';
import { apiRoutes } from '@/lib/api-routes';
import { type FixtureRole } from '@/lib/session/fixture-actors';

import {
  fixtureActor,
  mockAccess,
  mockAccounts,
  mockProperties,
  mockPropertyAccess,
  mockRoles,
  operationalKeys,
} from './access-fixtures';

type Fault = {
  status: number;
  code: string;
  errors?: Record<string, string[]>;
};

const fail = (
  status: number,
  code: string,
  field?: string,
  message?: string,
): never => {
  throw {
    status,
    code,
    errors: field
      ? { [field]: [message ?? 'Thông tin không hợp lệ.'] }
      : undefined,
  } satisfies Fault;
};

const validate = (condition: boolean, field: string, message: string) => {
  if (!condition) fail(400, 'validation_failed', field, message);
};

const revision = () => crypto.randomUUID();

// Member responses carry the member's display name, as the backend contract does.
const withMemberName = (userId: string, access: object) => ({
  ...access,
  displayName: mockAccounts[userId]?.displayName ?? userId,
});

/** Deliberate MSW simulation; these handlers do not establish backend enforcement. */
export const createAccessHandlers = (
  authenticate: (request: Request) => FixtureRole | null,
) => {
  const handle =
    (
      callback: (
        request: Request,
        params: Record<string, string | readonly string[]>,
      ) => unknown | Promise<unknown>,
    ) =>
    async ({
      request,
      params,
    }: {
      request: Request;
      params: Record<string, string | readonly string[]>;
    }) => {
      try {
        return HttpResponse.json(
          (await callback(request, params)) as JsonBodyType,
        );
      } catch (cause) {
        const fault = cause as Fault;

        return HttpResponse.json(
          {
            type: 'about:blank',
            title: 'Yêu cầu không thể hoàn tất.',
            status: fault.status ?? 500,
            code: fault.code ?? 'unexpected_error',
            traceId: 'mock-reference',
            errors: fault.errors,
          },
          {
            status: fault.status ?? 500,
            headers: { 'Content-Type': 'application/problem+json' },
          },
        );
      }
    };

  const actor = (request: Request) => {
    const name = authenticate(request);
    if (!name) return fail(401, 'authentication_required');

    return fixtureActor(name);
  };

  const authorize = (
    request: Request,
    propertyId: string | null,
    capability: string,
  ) => {
    const current = actor(request);

    if (!propertyId) {
      if (
        !current.hasGlobalPropertyAccess ||
        !current.globalCapabilities.includes(capability)
      )
        return fail(403, 'forbidden');

      return { actor: current, capabilities: current.globalCapabilities };
    }

    const access = mockPropertyAccess(current.id, propertyId);
    if (!access) return fail(404, 'resource_not_found');
    if (!access.effectiveCapabilities.includes(capability))
      return fail(403, 'forbidden');

    return { actor: current, capabilities: access.effectiveCapabilities };
  };

  const roleList = (request: Request, propertyId: string | null) => {
    if (propertyId) {
      const access = mockPropertyAccess(actor(request).id, propertyId);
      if (!access) return fail(404, 'resource_not_found');
      if (
        !['access.users.manage', 'access.roles.manage'].some((key) =>
          access.effectiveCapabilities.includes(key),
        )
      )
        return fail(403, 'forbidden');
    } else authorize(request, null, 'access.roles.manage');

    return mockRoles.filter((role) =>
      propertyId
        ? !role.isProtected &&
          (role.propertyId === null || role.propertyId === propertyId)
        : role.propertyId === null,
    );
  };

  const paged = <T>(
    request: Request,
    items: T[],
    matches: (item: T, search: string) => boolean,
  ) => {
    const params = new URL(request.url).searchParams;
    const page = Number(params.get('page') ?? 1),
      pageSize = Number(params.get('pageSize') ?? 20);
    const search = (params.get('search') ?? '').trim().toLocaleLowerCase();
    validate(
      Number.isInteger(page) &&
        page > 0 &&
        Number.isInteger(pageSize) &&
        pageSize >= 1 &&
        pageSize <= 100,
      'page',
      'Phân trang không hợp lệ.',
    );
    validate(search.length <= 100, 'search', 'Từ khóa tối đa 100 ký tự.');
    const filtered = items.filter((item) => matches(item, search));

    return {
      items: filtered.slice((page - 1) * pageSize, page * pageSize),
      totalCount: filtered.length,
      page,
      pageSize,
    };
  };

  const getTarget = (id: string, version?: string) => {
    const target = mockAccess[id];
    if (!target) return fail(404, 'resource_not_found');
    if (version && version !== target.accessVersion)
      return fail(409, 'concurrency_conflict');

    return target;
  };

  const validateAssignment = (
    propertyId: string,
    roleId: string,
    grants: string[],
    current: ReturnType<typeof authorize>,
  ) => {
    const property = mockProperties.find((item) => item.id === propertyId);
    if (!property) return fail(404, 'resource_not_found');
    const role = mockRoles.find((item) => item.id === roleId);
    validate(
      Boolean(
        role?.isActive &&
          !role.isProtected &&
          (role.propertyId === null || role.propertyId === propertyId),
      ),
      'roleId',
      'Vai trò không hợp lệ trong khu trọ.',
    );
    validate(
      grants.every((key) => operationalKeys.includes(key)) &&
        new Set(grants).size === grants.length,
      'extraCapabilities',
      'Quyền bổ sung phải hợp lệ.',
    );
    const next = [...new Set([...role!.capabilities, ...grants])];
    validate(
      next.includes('property.read'),
      'roleId',
      'Thành viên phải giữ property.read.',
    );
    if (
      !current.actor.hasGlobalPropertyAccess &&
      next.some((key) => !current.capabilities.includes(key))
    )
      return fail(403, 'forbidden');
  };

  const listUsers = (request: Request, propertyId: string | null) => {
    authorize(request, propertyId, 'access.users.manage');
    const users = Object.values(mockAccounts)
      .filter(
        (user) =>
          !propertyId ||
          mockAccess[user.id].assignments.some(
            (item) => item.propertyId === propertyId,
          ),
      )
      .map((user) => ({
        id: user.id,
        displayName: user.displayName,
        isActive: user.isActive,
        isGlobalOwner: mockAccess[user.id].isGlobalOwner,
      }));

    return paged(request, users, (user, search) =>
      `${user.displayName} ${mockAccounts[user.id].loginIdentifier}`
        .toLocaleLowerCase()
        .includes(search),
    );
  };

  const updateRole = async (
    request: Request,
    id: string,
    propertyId: string | null,
  ) => {
    const current = authorize(request, propertyId, 'access.roles.manage');
    const role = roleList(request, propertyId).find(
      (item) => item.id === id && item.propertyId === propertyId,
    );
    if (!role) return fail(404, 'resource_not_found');
    const body = (await request.json()) as RoleWrite;
    if (body.version !== role.version) return fail(409, 'concurrency_conflict');
    validate(
      Array.isArray(body.capabilities) &&
        new Set(body.capabilities).size === body.capabilities.length,
      'capabilities',
      'Quyền không hợp lệ.',
    );
    validate(
      role.isProtected ||
        body.capabilities.every((key) => operationalKeys.includes(key)),
      'capabilities',
      'Vai trò vận hành không chứa quyền Owner-only.',
    );
    if (body.capabilities.some((key) => !current.capabilities.includes(key)))
      return fail(403, 'forbidden');
    if (role.isProtected)
      validate(
        body.isActive &&
          ['access.users.manage', 'access.roles.manage'].every((key) =>
            body.capabilities.includes(key),
          ),
        'capabilities',
        'Owner phải giữ quyền quản trị.',
      );
    const own = propertyId
      ? mockPropertyAccess(current.actor.id, propertyId)
      : null;

    if (!current.actor.hasGlobalPropertyAccess && own?.roleId === id) {
      const next = [
        ...new Set([...body.capabilities, ...own.extraCapabilities]),
      ];
      if (
        !body.isActive ||
        next.length !== own.effectiveCapabilities.length ||
        next.some((key) => !own.effectiveCapabilities.includes(key))
      )
        return fail(403, 'forbidden');
    }

    const nextAssignments = Object.values(mockAccess).map((user) => ({
      user,
      assignments: body.isActive
        ? user.assignments
        : user.assignments.filter((item) => item.roleId !== id),
    }));

    for (const { user, assignments } of nextAssignments) {
      if (
        mockAccounts[user.userId]?.isActive &&
        !user.isGlobalOwner &&
        user.assignments.some((item) => item.roleId === id)
      ) {
        const readable = assignments.some((item) => {
          const assignedRole = mockRoles.find(
            (candidate) => candidate.id === item.roleId,
          );
          const keys =
            item.roleId === id
              ? body.capabilities
              : assignedRole?.capabilities ?? [];

          return (
            assignedRole?.isActive &&
            [...keys, ...item.extraCapabilities].includes('property.read')
          );
        });
        validate(
          readable,
          'capabilities',
          'Người dùng phải giữ ít nhất một phân quyền có thể đọc.',
        );
      }
    }

    for (const { user, assignments } of nextAssignments) {
      if (
        user.assignments.some((item) => item.roleId === id) ||
        (role.isProtected && user.isGlobalOwner)
      ) {
        user.assignments = assignments;
        user.accessVersion = revision();
      }
    }

    Object.assign(role, {
      capabilities: body.capabilities,
      isActive: body.isActive,
      version: revision(),
    });

    return role;
  };

  return [
    http.get(
      `*${apiRoutes.properties.collection}`,
      handle((request) => {
        const current = actor(request);
        const visible = mockProperties.filter((property) =>
          mockPropertyAccess(
            current.id,
            property.id,
          )?.effectiveCapabilities.includes('property.read'),
        );
        const status = new URL(request.url).searchParams.get('status');

        return paged(
          request,
          visible.filter((property) => !status || property.status === status),
          (property, search) =>
            `${property.code} ${property.name}`
              .toLocaleLowerCase()
              .includes(search),
        );
      }),
    ),
    http.get(
      `*${apiRoutes.properties.detail(':propertyId')}`,
      handle((request, params) => {
        const id = String(params.propertyId);
        authorize(request, id, 'property.read');

        return (
          mockProperties.find((property) => property.id === id) ??
          fail(404, 'resource_not_found')
        );
      }),
    ),
    http.get(
      `*${apiRoutes.properties.access(':propertyId')}`,
      handle(
        (request, params) =>
          mockPropertyAccess(actor(request).id, String(params.propertyId)) ??
          fail(404, 'resource_not_found'),
      ),
    ),
    http.get(
      `*${apiRoutes.users.collection}`,
      handle((request) => listUsers(request, null)),
    ),
    http.get(
      `*${apiRoutes.properties.users(':propertyId')}`,
      handle((request, params) =>
        listUsers(request, String(params.propertyId)),
      ),
    ),
    http.get(
      `*${apiRoutes.users.access(':userId')}`,
      handle((request, params) => {
        authorize(request, null, 'access.users.manage');

        return getTarget(String(params.userId));
      }),
    ),
    http.put(
      `*${apiRoutes.users.access(':userId')}`,
      handle(async (request, params) => {
        const current = authorize(request, null, 'access.users.manage');
        const id = String(params.userId),
          body = (await request.json()) as UserAccessWrite;
        if (current.actor.id === id) return fail(403, 'forbidden');
        const target = getTarget(id, body.accessVersion);
        validate(
          Array.isArray(body.assignments) &&
            body.assignments.every(
              (item) => assignmentSchema.safeParse(item).success,
            ),
          'assignments',
          'Phân quyền không hợp lệ.',
        );
        validate(
          !body.isGlobalOwner || body.assignments.length === 0,
          'assignments',
          'Owner có phạm vi toàn hệ thống.',
        );
        validate(
          new Set(body.assignments.map((item) => item.propertyId)).size ===
            body.assignments.length,
          'assignments',
          'Khu trọ không được trùng.',
        );
        if (
          mockAccounts[id].isActive &&
          target.isGlobalOwner &&
          !body.isGlobalOwner
        )
          validate(
            Object.values(mockAccess).filter(
              (item) =>
                item.isGlobalOwner && mockAccounts[item.userId].isActive,
            ).length > 1,
            'isGlobalOwner',
            'Phải giữ ít nhất một Owner.',
          );
        if (mockAccounts[id].isActive && !body.isGlobalOwner)
          validate(
            body.assignments.length > 0,
            'assignments',
            'Người dùng hoạt động phải giữ phân quyền có thể đọc.',
          );
        for (const item of body.assignments)
          validateAssignment(
            item.propertyId,
            item.roleId,
            item.extraCapabilities,
            current,
          );
        Object.assign(target, {
          isGlobalOwner: body.isGlobalOwner,
          assignments: body.assignments,
          accessVersion: revision(),
        });

        return target;
      }),
    ),
    http.get(
      `*${apiRoutes.properties.memberAccess(':propertyId', ':userId')}`,
      handle((request, params) => {
        authorize(request, String(params.propertyId), 'access.users.manage');

        const access = mockPropertyAccess(
          String(params.userId),
          String(params.propertyId),
        );

        return access
          ? withMemberName(String(params.userId), access)
          : fail(404, 'resource_not_found');
      }),
    ),
    http.put(
      `*${apiRoutes.properties.memberAccess(':propertyId', ':userId')}`,
      handle(async (request, params) => {
        const propertyId = String(params.propertyId),
          id = String(params.userId);
        const current = authorize(request, propertyId, 'access.users.manage');
        if (current.actor.id === id) return fail(403, 'forbidden');
        const body = (await request.json()) as MemberAccessWrite,
          target = getTarget(id, body.accessVersion);
        const existing = target.assignments.find(
          (item) => item.propertyId === propertyId,
        );
        if (!current.actor.hasGlobalPropertyAccess && !existing)
          return fail(404, 'resource_not_found');
        if (target.isGlobalOwner) return fail(403, 'forbidden');
        const other = target.assignments.filter(
          (item) => item.propertyId !== propertyId,
        );

        if (body.roleId) {
          validateAssignment(
            propertyId,
            body.roleId,
            body.extraCapabilities,
            current,
          );
          other.push({
            propertyId,
            roleId: body.roleId,
            extraCapabilities: body.extraCapabilities,
          });
        } else {
          validate(
            body.extraCapabilities.length === 0,
            'extraCapabilities',
            'Gỡ thành viên phải gỡ quyền bổ sung.',
          );
          validate(
            !mockAccounts[id].isActive ||
              other.some((assignment) =>
                mockPropertyAccess(
                  id,
                  assignment.propertyId,
                )?.effectiveCapabilities.includes('property.read'),
              ),
            'assignments',
            'Người dùng phải giữ ít nhất một khu trọ có thể đọc.',
          );
        }

        target.assignments = other;
        target.accessVersion = revision();

        return withMemberName(
          id,
          mockPropertyAccess(id, propertyId) ?? {
            propertyId,
            roleId: null,
            roleName: null,
            roleCapabilities: [],
            extraCapabilities: [],
            effectiveCapabilities: [],
            accessVersion: target.accessVersion,
            hasGlobalAccess: false,
          },
        );
      }),
    ),
    http.get(
      `*${apiRoutes.roles.collection}`,
      handle((request) => roleList(request, null)),
    ),
    http.get(
      `*${apiRoutes.properties.roles(':propertyId')}`,
      handle((request, params) => roleList(request, String(params.propertyId))),
    ),
    http.put(
      `*${apiRoutes.roles.detail(':roleId')}`,
      handle((request, params) =>
        updateRole(request, String(params.roleId), null),
      ),
    ),
    http.put(
      `*${apiRoutes.properties.role(':propertyId', ':roleId')}`,
      handle((request, params) =>
        updateRole(request, String(params.roleId), String(params.propertyId)),
      ),
    ),
    http.post(
      `*${apiRoutes.properties.roles(':propertyId')}`,
      handle(async (request, params) => {
        const propertyId = String(params.propertyId),
          current = authorize(request, propertyId, 'access.roles.manage');
        const body = (await request.json()) as RoleCreate;
        validate(
          Boolean(body.name?.trim()) && body.name.trim().length <= 128,
          'name',
          'Tên vai trò từ 1 đến 128 ký tự.',
        );
        validate(
          !mockRoles.some(
            (role) =>
              role.propertyId === propertyId &&
              role.name.toLocaleLowerCase() ===
                body.name.trim().toLocaleLowerCase(),
          ),
          'name',
          'Tên vai trò đã tồn tại.',
        );
        validate(
          body.capabilities.every((key) => operationalKeys.includes(key)) &&
            new Set(body.capabilities).size === body.capabilities.length,
          'capabilities',
          'Quyền không hợp lệ.',
        );
        if (
          body.capabilities.some((key) => !current.capabilities.includes(key))
        )
          return fail(403, 'forbidden');
        const role = {
          id: revision(),
          propertyId,
          name: body.name.trim(),
          capabilities: body.capabilities,
          isActive: true,
          isProtected: false,
          version: revision(),
        };
        mockRoles.push(role);

        return role;
      }),
    ),
    http.get(
      `*${apiRoutes.capabilities}`,
      handle((request) => {
        authorize(request, null, 'access.roles.manage');

        return localCapabilityMetadata;
      }),
    ),
  ];
};
