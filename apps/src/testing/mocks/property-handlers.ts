import { http, HttpResponse, type JsonBodyType } from 'msw';
import { z } from 'zod';

import {
  propertyCreateSchema,
  floorCreateSchema,
  floorUpdateSchema,
  buildingCreateSchema,
  buildingUpdateSchema,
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
  mockRooms,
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

  const buildingTarget = (propertyId: string, id: string, version?: number) => {
    const item = mockBuildings.find(
      (entry) => entry.propertyId === propertyId && entry.id === id,
    );
    if (!item) return fail(404, 'resource_not_found');
    if (version !== undefined && item.version !== version)
      return fail(409, 'concurrency_conflict', undefined, item.version);

    return item;
  };

  const activeProperty = (propertyId: string) => {
    const property = mockProperties.find((entry) => entry.id === propertyId);
    if (!property) return fail(404, 'resource_not_found');
    if (property.status !== 'active') return fail(409, 'lifecycle_conflict');
  };

  const floorTarget = (p: string, b: string, id: string, version?: number) => {
    buildingTarget(p, b);
    const item = mockFloors.find(
      (entry) =>
        entry.propertyId === p && entry.buildingId === b && entry.id === id,
    );
    if (!item) return fail(404, 'resource_not_found');
    if (version !== undefined && item.version !== version)
      return fail(409, 'concurrency_conflict', undefined, item.version);

    return item;
  };

  const activeBuilding = (p: string, b: string) => {
    activeProperty(p);
    if (buildingTarget(p, b).status !== 'active')
      return fail(409, 'lifecycle_conflict');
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
            if (
              action === 'deactivate' &&
              mockRooms.some(
                (room) =>
                  room.propertyId === property.id && room.status !== 'inactive',
              )
            )
              return fail(409, 'lifecycle_conflict');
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
      `*${apiRoutes.buildings.detail(':propertyId', ':buildingId')}`,
      ({ request, params }) =>
        execute(() => {
          const p = String(params.propertyId);
          authorized(request, p, 'property.read');

          return buildingTarget(p, String(params.buildingId));
        }),
    ),
    http.post(
      `*${apiRoutes.buildings.collection(':propertyId')}`,
      ({ request, params }) =>
        execute(async () => {
          const p = String(params.propertyId);
          authorized(request, p, 'property.manage');
          activeProperty(p);
          const input = validate(buildingCreateSchema, await request.json());
          if (
            mockBuildings.some(
              (item) =>
                item.propertyId === p &&
                item.code.toUpperCase() === input.code.toUpperCase(),
            )
          )
            return fail(409, 'duplicate_resource', {
              Code: ['Mã tòa nhà đã tồn tại.'],
            });
          const item = {
            ...input,
            id: crypto.randomUUID(),
            propertyId: p,
            status: 'active' as const,
            version: 1,
          };
          mockBuildings.push(item);

          return HttpResponse.json(item, { status: 201 });
        }),
    ),
    http.put(
      `*${apiRoutes.buildings.detail(':propertyId', ':buildingId')}`,
      ({ request, params }) =>
        execute(async () => {
          const p = String(params.propertyId);
          authorized(request, p, 'property.manage');
          activeProperty(p);
          const input = validate(buildingUpdateSchema, await request.json());
          const item = buildingTarget(
            p,
            String(params.buildingId),
            input.version,
          );
          Object.assign(item, input, { version: item.version + 1 });

          return item;
        }),
    ),
    ...(['deactivate', 'reactivate'] as const).map((action) =>
      http.post(
        `*${apiRoutes.buildings[action](':propertyId', ':buildingId')}`,
        ({ request, params }) =>
          execute(async () => {
            const p = String(params.propertyId);
            authorized(request, p, 'property.manage');
            const input = validate(
              hierarchyLifecycleSchema,
              await request.json(),
            );
            const item = buildingTarget(
              p,
              String(params.buildingId),
              input.version,
            );
            if (action === 'reactivate') activeProperty(p);
            if (
              action === 'deactivate' &&
              mockRooms.some(
                (room) =>
                  room.propertyId === p &&
                  room.buildingId === item.id &&
                  room.status !== 'inactive',
              )
            )
              return fail(409, 'lifecycle_conflict');
            const status = action === 'deactivate' ? 'inactive' : 'active';
            if (
              item.status === status ||
              (action === 'deactivate' &&
                mockFloors.some(
                  (floor) =>
                    floor.propertyId === p &&
                    floor.buildingId === item.id &&
                    floor.status === 'active',
                ))
            )
              return fail(409, 'lifecycle_conflict');
            item.status = status;
            item.version++;

            return item;
          }),
      ),
    ),
    http.get(
      `*${apiRoutes.floors.collection(':propertyId', ':buildingId')}`,
      ({ request, params }) =>
        execute(() => {
          const p = String(params.propertyId),
            b = String(params.buildingId);
          authorized(request, p, 'property.read');
          buildingTarget(p, b);
          const query = new URL(request.url).searchParams;
          const page = Number(query.get('page') ?? 1),
            pageSize = Number(query.get('pageSize') ?? 20),
            search = (query.get('search') ?? '').trim().toUpperCase(),
            status = query.get('status');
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
          const items = mockFloors
            .filter(
              (item) =>
                item.propertyId === p &&
                item.buildingId === b &&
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
    http.get(
      `*${apiRoutes.floors.detail(':propertyId', ':buildingId', ':floorId')}`,
      ({ request, params }) =>
        execute(() => {
          const p = String(params.propertyId);
          authorized(request, p, 'property.read');

          return floorTarget(
            p,
            String(params.buildingId),
            String(params.floorId),
          );
        }),
    ),
    http.post(
      `*${apiRoutes.floors.collection(':propertyId', ':buildingId')}`,
      ({ request, params }) =>
        execute(async () => {
          const p = String(params.propertyId),
            b = String(params.buildingId);
          authorized(request, p, 'property.manage');
          activeBuilding(p, b);
          const input = validate(floorCreateSchema, await request.json());
          if (
            mockFloors.some(
              (item) =>
                item.propertyId === p &&
                item.buildingId === b &&
                item.code.toUpperCase() === input.code.toUpperCase(),
            )
          )
            return fail(409, 'duplicate_resource', {
              Code: ['Mã tầng đã tồn tại.'],
            });
          const item = {
            ...input,
            id: crypto.randomUUID(),
            propertyId: p,
            buildingId: b,
            status: 'active' as const,
            version: 1,
          };
          mockFloors.push(item);

          return HttpResponse.json(item, { status: 201 });
        }),
    ),
    http.put(
      `*${apiRoutes.floors.detail(':propertyId', ':buildingId', ':floorId')}`,
      ({ request, params }) =>
        execute(async () => {
          const p = String(params.propertyId),
            b = String(params.buildingId);
          authorized(request, p, 'property.manage');
          activeBuilding(p, b);
          const input = validate(floorUpdateSchema, await request.json());
          const item = floorTarget(p, b, String(params.floorId), input.version);
          Object.assign(item, input, { version: item.version + 1 });

          return item;
        }),
    ),
    ...(['deactivate', 'reactivate'] as const).map((action) =>
      http.post(
        `*${apiRoutes.floors[action](':propertyId', ':buildingId', ':floorId')}`,
        ({ request, params }) =>
          execute(async () => {
            const p = String(params.propertyId),
              b = String(params.buildingId);
            authorized(request, p, 'property.manage');
            const input = validate(
              hierarchyLifecycleSchema,
              await request.json(),
            );
            const item = floorTarget(
              p,
              b,
              String(params.floorId),
              input.version,
            );
            if (action === 'reactivate') activeBuilding(p, b);
            if (
              action === 'deactivate' &&
              mockRooms.some(
                (room) =>
                  room.propertyId === p &&
                  room.floorId === item.id &&
                  room.status !== 'inactive',
              )
            )
              return fail(409, 'lifecycle_conflict');
            const status = action === 'deactivate' ? 'inactive' : 'active';
            if (item.status === status) return fail(409, 'lifecycle_conflict');
            item.status = status;
            item.version++;

            return item;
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
