import { http, HttpResponse, type JsonBodyType } from 'msw';
import { z } from 'zod';

import {
  propertyCreateSchema,
  propertyUpdateSchema,
  hierarchyLifecycleSchema,
} from '@/features/properties/api/hierarchy-contracts';
import { apiRoutes } from '@/lib/api-routes';
import type { FixtureRole } from '@/lib/session/fixture-actors';

import {
  fixtureActor,
  mockProperties,
  mockBuildings,
  mockFloors,
  mockPropertyAccess,
} from './access-fixtures';

/** Stateful UI simulation only; authorization/atomicity require real-backend evidence. */
export const createPropertyHandlers = (
  authenticate: (request: Request) => FixtureRole | null,
) => {
  const fail = (
    status: number,
    code: string,
    errors?: Record<string, string[]>,
    currentVersion?: number,
  ): never => {
    throw { status, code, errors, currentVersion };
  };
  const authorized = (
    request: Request,
    propertyId: string | null,
    capability: string,
  ) => {
    const role = authenticate(request);
    if (!role) return fail(401, 'authentication_required');
    const actor = fixtureActor(role);
    if (propertyId) {
      const access = mockPropertyAccess(actor.id, propertyId);
      if (!access) return fail(404, 'resource_not_found');
      if (!access.effectiveCapabilities.includes(capability))
        return fail(403, 'forbidden');
    } else if (
      !actor.hasGlobalPropertyAccess ||
      !actor.globalCapabilities.includes(capability)
    )
      return fail(403, 'forbidden');
  };
  const validate = <Schema extends z.ZodTypeAny>(
    schema: Schema,
    input: unknown,
  ): z.output<Schema> => {
    const parsed = schema.safeParse(input);
    if (!parsed.success)
      return fail(
        400,
        'validation_failed',
        Object.fromEntries(
          parsed.error.issues.map((issue) => [
            issue.path.join('.'),
            [issue.message],
          ]),
        ),
      );
    return parsed.data;
  };
  const execute = async (work: () => unknown | Promise<unknown>) => {
    try {
      const result = await work();
      return result instanceof HttpResponse
        ? result
        : HttpResponse.json(result as JsonBodyType);
    } catch (cause) {
      const fault = cause as {
        status: number;
        code: string;
        errors?: Record<string, string[]>;
        currentVersion?: number;
      };
      return HttpResponse.json(
        {
          title: 'Không thể hoàn tất yêu cầu.',
          status: fault.status ?? 500,
          code: fault.code ?? 'unexpected_error',
          errors: fault.errors,
          currentVersion: fault.currentVersion?.toString(),
        },
        {
          status: fault.status ?? 500,
          headers: { 'Content-Type': 'application/problem+json' },
        },
      );
    }
  };
  const target = (id: string, version: number) => {
    const property = mockProperties.find((item) => item.id === id);
    if (!property) return fail(404, 'resource_not_found');
    if (property.version !== version)
      return fail(409, 'concurrency_conflict', undefined, property.version);
    return property;
  };
  return [
    http.post(`*${apiRoutes.properties.collection}`, ({ request }) =>
      execute(async () => {
        authorized(request, null, 'property.create');
        const input = validate(propertyCreateSchema, await request.json());
        if (
          mockProperties.some(
            (item) => item.code.toUpperCase() === input.code.toUpperCase(),
          )
        )
          return fail(409, 'duplicate_resource', {
            Code: ['Mã khu trọ đã tồn tại.'],
          });
        const property = {
          ...input,
          id: crypto.randomUUID(),
          status: 'active' as const,
          version: 1,
        };
        mockProperties.push(property);
        return HttpResponse.json(property, { status: 201 });
      }),
    ),
    http.put(
      `*${apiRoutes.properties.detail(':propertyId')}`,
      ({ request, params }) =>
        execute(async () => {
          const id = String(params.propertyId);
          authorized(request, id, 'property.manage');
          const input = validate(propertyUpdateSchema, await request.json());
          const property = target(id, input.version);
          Object.assign(property, input, { version: property.version + 1 });
          return property;
        }),
    ),
    ...(['deactivate', 'reactivate'] as const).map((action) =>
      http.post(
        `*${apiRoutes.properties[action](':propertyId')}`,
        ({ request, params }) =>
          execute(async () => {
            authorized(request, null, 'property.create');
            const input = validate(
              hierarchyLifecycleSchema,
              await request.json(),
            );
            const property = target(String(params.propertyId), input.version);
            const status = action === 'deactivate' ? 'inactive' : 'active';
            if (
              property.status === status ||
              (action === 'deactivate' &&
                [...mockBuildings, ...mockFloors].some(
                  (item) =>
                    item.propertyId === property.id && item.status === 'active',
                ))
            )
              return fail(409, 'lifecycle_conflict');
            property.status = status;
            property.version++;
            return {
              id: property.id,
              code: property.code,
              status: property.status,
              version: property.version,
            };
          }),
      ),
    ),
    http.get(
      `*${apiRoutes.buildings.collection(':propertyId')}`,
      ({ request, params }) =>
        execute(() => {
          const propertyId = String(params.propertyId);
          authorized(request, propertyId, 'property.read');
          const paramsQuery = new URL(request.url).searchParams;
          const page = Number(paramsQuery.get('page') ?? 1),
            pageSize = Number(paramsQuery.get('pageSize') ?? 20),
            search = (paramsQuery.get('search') ?? '').trim().toUpperCase(),
            status = paramsQuery.get('status');
          if (
            !Number.isSafeInteger(page) ||
            page < 1 ||
            !Number.isInteger(pageSize) ||
            pageSize < 1 ||
            pageSize > 100 ||
            search.length > 100 ||
            (status && !['active', 'inactive'].includes(status))
          )
            return fail(400, 'validation_failed');
          const items = mockBuildings
            .filter(
              (item) =>
                item.propertyId === propertyId &&
                (!status || item.status === status) &&
                `${item.code} ${item.name}`.toUpperCase().includes(search),
            )
            .sort((a, b) =>
              a.code.toUpperCase() < b.code.toUpperCase()
                ? -1
                : a.code.toUpperCase() > b.code.toUpperCase()
                  ? 1
                  : a.id.localeCompare(b.id),
            );
          return {
            items: items.slice((page - 1) * pageSize, page * pageSize),
            totalCount: items.length,
            page,
            pageSize,
          };
        }),
    ),
  ];
};
