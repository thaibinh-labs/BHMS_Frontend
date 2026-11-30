import { http, HttpResponse, type JsonBodyType } from 'msw';
import type { z } from 'zod';

import {
  methodsFor,
  priceOf,
  seriesCreateSchema,
  serviceCreateSchema,
  serviceRenameSchema,
  versionCancelSchema,
  versionCreateSchema,
  versionOnlySchema,
  versionUpdateSchema,
  type CalculationMethod,
  type ChargeTiming,
  type ServiceCategory,
  type VersionStatus,
} from '@/features/billing/api/billing-contracts';
import { apiRoutes } from '@/lib/api-routes';
import type { CapabilityKey } from '@/lib/capabilities';
import type { FixtureRole } from '@/lib/session/fixture-actors';

import {
  fixtureActor,
  mockProperties,
  mockPropertyAccess,
} from './access-fixtures';

export type StoredVersion = {
  id: string;
  startMonth: string;
  method: CalculationMethod;
  unitPrice: number | null;
  fixedAmount: number | null;
  note: string | null;
  status: VersionStatus;
  version: number;
};

export type StoredSeries = {
  id: string;
  name: string;
  timing: ChargeTiming;
  isDefault: boolean;
  version: number;
  versions: StoredVersion[];
};

export type StoredService = {
  id: string;
  propertyId: string;
  code: string;
  name: string;
  category: ServiceCategory;
  version: number;
  series: StoredSeries[];
};

export let mockServices: StoredService[] = [];
let receipts = new Map<string, { body: string; response: JsonBodyType }>();

export const resetBillingFixtures = () => {
  mockServices = [];
  receipts = new Map();
};

type Fault = {
  status: number;
  code: string;
  errors?: Record<string, string[]>;
};

const fail = (
  status: number,
  code: string,
  errors?: Record<string, string[]>,
): never => {
  throw { status, code, errors } satisfies Fault;
};

const execute = async (
  work: () => unknown | Promise<unknown>,
  status = 200,
) => {
  try {
    return HttpResponse.json((await work()) as JsonBodyType, { status });
  } catch (cause) {
    const fault = cause as Partial<Fault>;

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

const validate = <S extends z.ZodType>(schema: S, input: unknown) => {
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

  return result.data as z.output<S>;
};

const bump = (record: { version: number }) => {
  record.version += 1;
};

/** UI simulation of the service and price routes; the backend tests own the rules. */
export const createBillingHandlers = (
  authenticate: (request: Request) => FixtureRole | null,
) => {
  const authorize = (
    request: Request,
    propertyId: string,
    capability: CapabilityKey,
  ) => {
    const role = authenticate(request);
    if (!role) return fail(401, 'authentication_required');
    const access = mockPropertyAccess(fixtureActor(role).id, propertyId);
    if (!access || !mockProperties.some((p) => p.id === propertyId))
      return fail(404, 'resource_not_found');
    if (!access.effectiveCapabilities.includes(capability))
      return fail(403, 'forbidden');
  };

  const serviceOf = (propertyId: string, serviceId: string) =>
    mockServices.find(
      (service) =>
        service.id === serviceId && service.propertyId === propertyId,
    ) ?? fail(404, 'resource_not_found');

  const seriesOf = (service: StoredService, seriesId: string) =>
    service.series.find((series) => series.id === seriesId) ??
    fail(404, 'resource_not_found');

  const versionOf = (service: StoredService, versionId: string) => {
    for (const series of service.series) {
      const version = series.versions.find((item) => item.id === versionId);
      if (version) return { series, version };
    }

    return fail(404, 'resource_not_found');
  };

  const stale = (record: { version: number }, version: number) => {
    if (record.version !== version) fail(409, 'concurrency_conflict');
  };

  const changed = (id: string, serviceId: string, version: number) => ({
    id,
    serviceId,
    version,
  });

  const checkPrice = (
    service: StoredService,
    series: StoredSeries,
    input: { method: CalculationMethod },
  ) => {
    if (!methodsFor(service.category, series.timing).includes(input.method))
      fail(400, 'validation_failed', { Method: ['Method does not fit.'] });
  };

  const sorted = (series: StoredSeries) => ({
    ...series,
    versions: [...series.versions].sort((a, b) =>
      b.startMonth.localeCompare(a.startMonth),
    ),
  });

  const base = (propertyId: string) =>
    apiRoutes.services.collection(propertyId);

  return [
    http.get(`*${base(':propertyId')}`, ({ request, params }) =>
      execute(() => {
        const propertyId = String(params.propertyId);
        authorize(request, propertyId, 'billing.read');

        return mockServices
          .filter((service) => service.propertyId === propertyId)
          .sort((a, b) => a.code.localeCompare(b.code))
          .map((service) => ({
            id: service.id,
            code: service.code,
            name: service.name,
            category: service.category,
            version: service.version,
            series: [...service.series]
              .sort(
                (a, b) =>
                  Number(b.isDefault) - Number(a.isDefault) ||
                  a.name.localeCompare(b.name),
              )
              .map(sorted),
          }));
      }),
    ),
    http.post(`*${base(':propertyId')}`, async ({ request, params }) => {
      const propertyId = String(params.propertyId);
      const text = await request.text();

      return execute(() => {
        authorize(request, propertyId, 'billing.manage');
        const key = request.headers.get('Idempotency-Key');
        if (!key) return fail(400, 'validation_failed');
        const replay = receipts.get(key);

        if (replay) {
          if (replay.body !== text)
            return fail(409, 'idempotency_key_conflict');

          return replay.response;
        }

        const input = validate(serviceCreateSchema, JSON.parse(text));
        const mine = mockServices.filter(
          (service) => service.propertyId === propertyId,
        );
        if (
          mine.some(
            (service) =>
              service.code.toUpperCase() === input.code.toUpperCase() ||
              (input.category !== 'other' &&
                service.category === input.category),
          )
        )
          return fail(409, 'duplicate_resource');
        const service: StoredService = {
          id: crypto.randomUUID(),
          propertyId,
          code: input.code,
          name: input.name,
          category: input.category,
          version: 1,
          series: [
            {
              id: crypto.randomUUID(),
              name: input.seriesName,
              timing: input.timing,
              isDefault: true,
              version: 1,
              versions: [],
            },
          ],
        };
        mockServices.push(service);
        const response = changed(service.id, service.id, service.version);
        receipts.set(key, { body: text, response });

        return response;
      }, 201);
    }),
    http.put(
      `*${apiRoutes.services.detail(':propertyId', ':serviceId')}`,
      async ({ request, params }) => {
        const body: unknown = await request.json();

        return execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'billing.manage');
          const service = serviceOf(propertyId, String(params.serviceId));
          const input = validate(serviceRenameSchema, body);
          stale(service, input.version);
          service.name = input.name;
          bump(service);

          return changed(service.id, service.id, service.version);
        });
      },
    ),
    http.post(
      `*${apiRoutes.services.series(':propertyId', ':serviceId')}`,
      async ({ request, params }) => {
        const body: unknown = await request.json();

        return execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'billing.manage');
          const service = serviceOf(propertyId, String(params.serviceId));
          const input = validate(seriesCreateSchema, body);
          const series: StoredSeries = {
            id: crypto.randomUUID(),
            ...input,
            isDefault: false,
            version: 1,
            versions: [],
          };
          service.series.push(series);

          return changed(series.id, service.id, series.version);
        }, 201);
      },
    ),
    http.put(
      `*${apiRoutes.services.seriesDetail(':propertyId', ':serviceId', ':seriesId')}`,
      async ({ request, params }) => {
        const body: unknown = await request.json();

        return execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'billing.manage');
          const service = serviceOf(propertyId, String(params.serviceId));
          const series = seriesOf(service, String(params.seriesId));
          const input = validate(serviceRenameSchema, body);
          stale(series, input.version);
          series.name = input.name;
          bump(series);

          return changed(series.id, service.id, series.version);
        });
      },
    ),
    http.post(
      `*${apiRoutes.services.seriesDefault(':propertyId', ':serviceId', ':seriesId')}`,
      async ({ request, params }) => {
        const body: unknown = await request.json();

        return execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'billing.manage');
          const service = serviceOf(propertyId, String(params.serviceId));
          const series = seriesOf(service, String(params.seriesId));
          stale(series, validate(versionOnlySchema, body).version);

          for (const other of service.series)
            if (other.isDefault && other !== series) {
              other.isDefault = false;
              bump(other);
            }

          if (!series.isDefault) {
            series.isDefault = true;
            bump(series);
          }

          return changed(series.id, service.id, series.version);
        });
      },
    ),
    http.post(
      `*${apiRoutes.services.versions(':propertyId', ':serviceId', ':seriesId')}`,
      async ({ request, params }) => {
        const body: unknown = await request.json();

        return execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'billing.manage');
          const service = serviceOf(propertyId, String(params.serviceId));
          const series = seriesOf(service, String(params.seriesId));
          const input = validate(versionCreateSchema, body);
          checkPrice(service, series, input);
          const version: StoredVersion = {
            id: crypto.randomUUID(),
            startMonth: input.startMonth,
            method: input.method,
            unitPrice: input.unitPrice,
            fixedAmount: input.fixedAmount,
            note: input.note,
            status: 'draft',
            version: 1,
          };
          series.versions.push(version);

          return changed(version.id, service.id, version.version);
        }, 201);
      },
    ),
    http.put(
      `*${apiRoutes.services.version(':propertyId', ':serviceId', ':versionId')}`,
      async ({ request, params }) => {
        const body: unknown = await request.json();

        return execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'billing.manage');
          const service = serviceOf(propertyId, String(params.serviceId));
          const { series, version } = versionOf(
            service,
            String(params.versionId),
          );
          const input = validate(versionUpdateSchema, body);
          stale(version, input.version);
          if (version.status === 'cancelled')
            return fail(409, 'lifecycle_conflict');
          if (version.status === 'active' && !input.reason)
            return fail(400, 'validation_failed', {
              Reason: ['A reason is required.'],
            });
          checkPrice(service, series, input);
          Object.assign(version, {
            startMonth: input.startMonth,
            method: input.method,
            unitPrice: priceOf(input.method) ? input.unitPrice : null,
            fixedAmount: priceOf(input.method) ? input.fixedAmount : null,
            note: input.note,
          });
          bump(version);

          return changed(version.id, service.id, version.version);
        });
      },
    ),
    http.post(
      `*${apiRoutes.services.publish(':propertyId', ':serviceId', ':versionId')}`,
      async ({ request, params }) => {
        const body: unknown = await request.json();

        return execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'billing.manage');
          const service = serviceOf(propertyId, String(params.serviceId));
          const { series, version } = versionOf(
            service,
            String(params.versionId),
          );
          stale(version, validate(versionOnlySchema, body).version);
          if (
            version.status !== 'draft' ||
            series.versions.some(
              (other) =>
                other.status === 'active' &&
                other.startMonth === version.startMonth,
            )
          )
            return fail(409, 'lifecycle_conflict');
          version.status = 'active';
          bump(version);

          return changed(version.id, service.id, version.version);
        });
      },
    ),
    http.post(
      `*${apiRoutes.services.cancel(':propertyId', ':serviceId', ':versionId')}`,
      async ({ request, params }) => {
        const body: unknown = await request.json();

        return execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'billing.manage');
          const service = serviceOf(propertyId, String(params.serviceId));
          const { version } = versionOf(service, String(params.versionId));
          const input = validate(versionCancelSchema, body);
          stale(version, input.version);
          if (version.status !== 'active')
            return fail(409, 'lifecycle_conflict');
          version.status = 'cancelled';
          bump(version);

          return changed(version.id, service.id, version.version);
        });
      },
    ),
  ];
};
