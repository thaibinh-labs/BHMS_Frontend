import { http, HttpResponse, type JsonBodyType } from 'msw';
import { z } from 'zod';

import {
  roomCreateSchema,
  roomUpdateSchema,
  roomLifecycleSchema,
  roomListInputSchema,
  type RoomMutationResult,
} from '@/features/properties/api/room-contracts';
import { apiRoutes } from '@/lib/api-routes';
import type { FixtureRole } from '@/lib/session/fixture-actors';

import {
  fixtureActor,
  mockPropertyAccess,
  mockProperties,
  mockBuildings,
  mockFloors,
  mockRooms,
} from './access-fixtures';
import { mockContracts } from './contract-handlers';

/** UI simulation only: production authorization, transactions and audit remain backend acceptance. */
export const createRoomHandlers = (
  authenticate: (request: Request) => FixtureRole | null,
) => {
  const fail = (
    status: number,
    code: string,
    errors?: Record<string, string[]>,
  ): never => {
    throw { status, code, errors };
  };

  const execute = async (work: () => unknown | Promise<unknown>) => {
    try {
      const data = await work();

      return data instanceof HttpResponse
        ? data
        : HttpResponse.json(data as JsonBodyType);
    } catch (cause) {
      const fault = cause as {
        status?: number;
        code?: string;
        errors?: Record<string, string[]>;
      };

      return HttpResponse.json(
        {
          title: 'Không thể hoàn tất yêu cầu.',
          code: fault.code ?? 'unexpected_error',
          errors: fault.errors,
        },
        { status: fault.status ?? 500 },
      );
    }
  };

  const authorize = (request: Request, propertyId: string, write: boolean) => {
    const role = authenticate(request);
    if (!role) return fail(401, 'authentication_required');
    const access = mockPropertyAccess(fixtureActor(role).id, propertyId);
    if (!access || !mockProperties.some((p) => p.id === propertyId))
      return fail(404, 'resource_not_found');
    if (
      !access.effectiveCapabilities.includes(
        write ? 'property.manage' : 'property.read',
      )
    )
      return fail(403, 'forbidden');
  };

  const validate = <S extends z.ZodType>(
    schema: S,
    input: unknown,
  ): z.output<S> => {
    const result = schema.safeParse(input);
    if (!result.success)
      return fail(
        400,
        'validation_failed',
        Object.fromEntries(
          result.error.issues.map((issue) => [
            issue.path
              .map((part) =>
                String(part).replace(/^./, (first) => first.toUpperCase()),
              )
              .join('.'),
            [issue.message],
          ]),
        ),
      );

    return result.data;
  };

  const target = (propertyId: string, id: string) =>
    mockRooms.find((r) => r.propertyId === propertyId && r.id === id) ??
    fail(404, 'resource_not_found');

  const branch = (
    propertyId: string,
    buildingId: string | null,
    floorId: string | null,
  ) => {
    const property = mockProperties.find((p) => p.id === propertyId)!;
    const building = buildingId
      ? mockBuildings.find(
          (b) => b.propertyId === propertyId && b.id === buildingId,
        ) ?? fail(404, 'resource_not_found')
      : null;
    const floor = floorId
      ? mockFloors.find(
          (f) =>
            f.propertyId === propertyId &&
            f.buildingId === buildingId &&
            f.id === floorId,
        ) ?? fail(404, 'resource_not_found')
      : null;
    if (
      property.status !== 'active' ||
      (building && building.status !== 'active') ||
      (floor && floor.status !== 'active')
    )
      fail(409, 'lifecycle_conflict');
  };

  const enrich = (room: RoomMutationResult) => {
    const p = mockProperties.find((p) => p.id === room.propertyId)!;
    const b = mockBuildings.find((b) => b.id === room.buildingId);
    const f = mockFloors.find((f) => f.id === room.floorId);

    return {
      ...room,
      propertyCode: p.code,
      propertyName: p.name,
      buildingCode: b?.code ?? null,
      buildingName: b?.name ?? null,
      floorCode: f?.code ?? null,
      floorName: f?.name ?? null,
      // The stays that are active now, from the Contracts the mock keeps.
      currentOccupantCount: mockContracts
        .filter(
          (contract) => contract.roomId === room.id && contract.occupantsActive,
        )
        .reduce(
          (count, contract) => count + (contract.occupants?.length ?? 0),
          0,
        ),
    };
  };

  return [
    http.get(
      `*${apiRoutes.rooms.collection(':propertyId')}`,
      ({ request, params }) =>
        execute(() => {
          const p = String(params.propertyId);
          authorize(request, p, false);
          const url = new URL(request.url);
          const raw = Object.fromEntries(url.searchParams);
          const booleans: Record<string, boolean> = {};

          for (const key of ['availableOnly', 'independentOnly']) {
            if (!url.searchParams.has(key)) continue;
            if (
              url.searchParams.getAll(key).length !== 1 ||
              !/^(true|false)$/i.test(raw[key])
            )
              fail(400, 'validation_failed');
            booleans[key] = raw[key].toLowerCase() === 'true';
          }

          const input = validate(roomListInputSchema, {
            ...raw,
            ...booleans,
          });
          let items = mockRooms.filter((r) => r.propertyId === p);
          if (input.independentOnly)
            items = items.filter(
              (r) => r.buildingId === null && r.floorId === null,
            );
          if (input.buildingId)
            items = items.filter((r) => r.buildingId === input.buildingId);
          if (input.floorId)
            items = items.filter((r) => r.floorId === input.floorId);
          if (input.status)
            items = items.filter((r) => r.status === input.status);
          if (input.availableOnly)
            items = items.filter((r) => r.status === 'available');
          if (input.typeLabel?.trim())
            items = items.filter(
              (r) => r.typeLabel === input.typeLabel!.trim(),
            );
          if (input.search?.trim())
            items = items.filter((r) =>
              r.code.toUpperCase().includes(input.search!.trim().toUpperCase()),
            );
          items.sort(
            (a, b) =>
              a.code.toUpperCase().localeCompare(b.code.toUpperCase()) ||
              a.id.localeCompare(b.id),
          );
          const page = input.page ?? 1;
          const pageSize = input.pageSize ?? 20;

          return {
            items: items
              .slice((page - 1) * pageSize, page * pageSize)
              .map(enrich),
            totalCount: items.length,
            page,
            pageSize,
          };
        }),
    ),
    http.get(
      `*${apiRoutes.rooms.detail(':propertyId', ':roomId')}`,
      ({ request, params }) =>
        execute(() => {
          const p = String(params.propertyId);
          authorize(request, p, false);

          return enrich(target(p, String(params.roomId)));
        }),
    ),
    http.post(
      `*${apiRoutes.rooms.collection(':propertyId')}`,
      ({ request, params }) =>
        execute(async () => {
          const p = String(params.propertyId);
          authorize(request, p, true);
          const input = validate(roomCreateSchema, await request.json());
          branch(p, input.buildingId, input.floorId);
          if (
            mockRooms.some(
              (r) =>
                r.propertyId === p &&
                r.code.toUpperCase() === input.code.toUpperCase(),
            )
          )
            fail(409, 'duplicate_resource');
          const room = {
            ...input,
            id: crypto.randomUUID(),
            propertyId: p,
            version: 1,
          };
          mockRooms.push(room);

          return HttpResponse.json(room, { status: 201 });
        }),
    ),
    http.put(
      `*${apiRoutes.rooms.detail(':propertyId', ':roomId')}`,
      ({ request, params }) =>
        execute(async () => {
          const p = String(params.propertyId);
          authorize(request, p, true);
          const input = validate(roomUpdateSchema, await request.json());
          const room = target(p, String(params.roomId));
          if (room.version !== input.version) fail(409, 'concurrency_conflict');
          branch(p, input.buildingId, input.floorId);
          Object.assign(room, input, { version: room.version + 1 });

          return room;
        }),
    ),
    ...(['deactivate', 'reactivate'] as const).map((action) =>
      http.post(
        `*${apiRoutes.rooms[action](':propertyId', ':roomId')}`,
        ({ request, params }) =>
          execute(async () => {
            const p = String(params.propertyId);
            authorize(request, p, true);
            const input = validate(roomLifecycleSchema, await request.json());
            const room = target(p, String(params.roomId));
            if (room.version !== input.version)
              fail(409, 'concurrency_conflict');
            if (
              room.status !==
              (action === 'deactivate' ? 'available' : 'inactive')
            )
              fail(409, 'lifecycle_conflict');
            if (action === 'reactivate')
              branch(p, room.buildingId, room.floorId);
            room.status = action === 'deactivate' ? 'inactive' : 'available';
            room.version++;

            return room;
          }),
      ),
    ),
  ];
};
