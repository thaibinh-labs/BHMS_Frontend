import { http, HttpResponse, type JsonBodyType } from 'msw';

import { userAccessSchema } from '@/features/users/api/users';
import { apiRoutes } from '@/lib/api-routes';
import { type FixtureRole } from '@/lib/session/fixture-actors';

import {
  fixtureActor,
  mockAccess,
  mockAccounts,
  mockProperties,
  mockPropertyAccess,
  mockRoles,
  readMockAccount,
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

  /** Access administration is Owner-only. */
  const owner = (request: Request) => {
    const current = actor(request);
    if (
      !current.hasGlobalPropertyAccess ||
      !current.globalCapabilities.includes('access.users.manage')
    )
      return fail(403, 'forbidden');

    return current;
  };

  const authorize = (
    request: Request,
    propertyId: string,
    capability: string,
  ) => {
    const access = mockPropertyAccess(actor(request).id, propertyId);
    if (!access) return fail(404, 'resource_not_found');
    if (!access.effectiveCapabilities.includes(capability))
      return fail(403, 'forbidden');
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
      handle((request) => {
        owner(request);
        const propertyId = new URL(request.url).searchParams.get('propertyId');
        if (
          propertyId &&
          !mockProperties.some((property) => property.id === propertyId)
        )
          return fail(404, 'resource_not_found');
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
      }),
    ),
    http.get(
      `*${apiRoutes.roles}`,
      handle((request) => {
        owner(request);

        return mockRoles;
      }),
    ),
    http.put(
      `*${apiRoutes.users.access(':userId')}`,
      handle(async (request, params) => {
        const current = owner(request);
        const id = String(params.userId);
        if (current.id === id) return fail(403, 'forbidden');
        const parsed = userAccessSchema.safeParse(await request.json());
        if (!parsed.success)
          return fail(400, 'validation_failed', 'assignments');
        const body = parsed.data;
        const target = mockAccess[id];
        if (!target) return fail(404, 'resource_not_found');
        if (body.accessVersion !== target.accessVersion)
          return fail(409, 'concurrency_conflict');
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
          if (
            !mockProperties.some((property) => property.id === item.propertyId)
          )
            return fail(404, 'resource_not_found');
        Object.assign(target, {
          isGlobalOwner: body.isGlobalOwner,
          assignments: body.assignments,
          accessVersion: crypto.randomUUID(),
        });
        mockAccounts[id].lastModifiedAtUtc = new Date().toISOString();
        mockAccounts[id].lastModifiedByUserId = current.id;

        return readMockAccount(id);
      }),
    ),
  ];
};
