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
import {
  periodFinalizeSchema,
  usageCorrectSchema,
  usageRecordSchema,
} from '@/features/billing/api/charge-contracts';
import { assignmentSetSchema } from '@/features/billing/api/contract-service-contracts';
import {
  meterCreateSchema,
  meterReplaceSchema,
  meterSearchSchema,
  meterStatusSchema,
  meterUpdateSchema,
  type MeterStatus,
  type ReadingContext,
  type Utility,
} from '@/features/billing/api/meter-contracts';
import {
  periodOpenSchema,
  readingCorrectSchema,
  readingsRecordSchema,
} from '@/features/billing/api/period-contracts';
import { nextDay, monthEnd } from '@/features/billing/lib/billing-labels';
import { apiRoutes } from '@/lib/api-routes';
import { businessToday } from '@/lib/business-date';
import type { CapabilityKey } from '@/lib/capabilities';
import type { FixtureRole } from '@/lib/session/fixture-actors';

import {
  fixtureActor,
  mockProperties,
  mockPropertyAccess,
  mockRooms,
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

export type StoredReading = {
  id: string;
  context: ReadingContext;
  readingDate: string;
  value: number;
  status: 'official' | 'superseded';
  recordedAt: string;
  billingPeriodId?: string;
  reason?: string | null;
  supersededById?: string | null;
};

export type StoredPeriod = {
  id: string;
  propertyId: string;
  code: string;
  startDate: string;
  endDate: string;
  status: 'open' | 'finalized';
  version: number;
  /** Meters the period does not need a reading for; every other active Meter is required. */
  notRequired?: string[];
};

export type StoredMeter = {
  id: string;
  propertyId: string;
  roomId: string;
  code: string;
  serial: string | null;
  note: string | null;
  utility: Utility;
  status: MeterStatus;
  replacesMeterId: string | null;
  replacedByMeterId: string | null;
  readings: StoredReading[];
  version: number;
};

export let mockServices: StoredService[] = [];
export let mockMeters: StoredMeter[] = [];
export let mockPeriods: StoredPeriod[] = [];

export type StoredChargeLine = {
  serviceId: string;
  serviceCode: string;
  seriesId: string;
  versionId: string;
  method: CalculationMethod;
  quantity: number;
  unitPrice: number | null;
  fixedAmount: number | null;
  amount: number;
  chargeableDays: number;
  daysInMonth: number;
  occupantDays: number;
  explanation: string;
  segments: {
    meterId: string;
    fromReadingId: string;
    toReadingId: string;
    fromValue: number;
    toValue: number;
    units: number;
  }[];
};

export type StoredContractCharges = {
  contractId: string;
  contractCode: string;
  roomId: string;
  roomCode: string;
  actualEndDate: string | null;
  finalized: boolean;
  charges: StoredChargeLine[];
  blockers: { serviceId: string; serviceCode: string; code: string }[];
  usages: { id: string; serviceId: string; quantity: number }[];
};

/** The charges preview of each period, by period id. The backend computes them; tests seed them. */
export let mockCharges: Record<string, StoredContractCharges[]> = {};

export type StoredAssignment = {
  id: string;
  contractId: string;
  serviceId: string;
  startMonth: string;
  choice: 'series' | 'not_applicable' | 'default';
  seriesId: string | null;
  reason: string;
  createdAt: string;
};

export let mockAssignments: StoredAssignment[] = [];
let receipts = new Map<string, { body: string; response: JsonBodyType }>();

export const resetBillingFixtures = () => {
  mockServices = [];
  mockMeters = [];
  mockPeriods = [];
  mockCharges = {};
  mockAssignments = [];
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

  const meterOf = (propertyId: string, meterId: string) =>
    mockMeters.find(
      (meter) => meter.id === meterId && meter.propertyId === propertyId,
    ) ?? fail(404, 'resource_not_found');

  const roomCode = (roomId: string) =>
    mockRooms.find((room) => room.id === roomId)?.code ?? '';

  const official = (meter: StoredMeter) =>
    meter.readings.filter((reading) => reading.status === 'official').at(-1);

  const unique = (
    propertyId: string,
    code: string,
    serial: string | null,
    except?: StoredMeter,
  ) => {
    const mine = mockMeters.filter(
      (meter) => meter.propertyId === propertyId && meter !== except,
    );
    if (
      mine.some(
        (meter) =>
          meter.code.toUpperCase() === code.toUpperCase() ||
          (serial !== null &&
            meter.status === 'active' &&
            meter.serial?.toUpperCase() === serial.toUpperCase()),
      )
    )
      fail(409, 'duplicate_resource');
  };

  const occupied = (propertyId: string, roomId: string, utility: Utility) =>
    mockMeters.some(
      (meter) =>
        meter.propertyId === propertyId &&
        meter.roomId === roomId &&
        meter.utility === utility &&
        meter.status === 'active',
    );

  const reading = (
    context: ReadingContext,
    readingDate: string,
    value: number,
  ): StoredReading => ({
    id: crypto.randomUUID(),
    context,
    readingDate,
    value,
    status: 'official',
    recordedAt: new Date().toISOString(),
  });

  const meterChanged = (meter: StoredMeter) => ({
    id: meter.id,
    propertyId: meter.propertyId,
    code: meter.code,
    status: meter.status,
    version: meter.version,
  });

  const unitOf = (utility: Utility) => (utility === 'water' ? 'm3' : 'kwh');

  const meterHandlers = [
    http.post(
      `*${apiRoutes.meters.search(':propertyId')}`,
      async ({ request, params }) => {
        const body: unknown = await request.json();

        return execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'billing.read');
          const input = validate(meterSearchSchema, body);
          const rows = mockMeters
            .filter(
              (meter) =>
                meter.propertyId === propertyId &&
                (!input.code ||
                  meter.code
                    .toUpperCase()
                    .includes(input.code.toUpperCase())) &&
                (!input.roomId || meter.roomId === input.roomId) &&
                (!input.utility || meter.utility === input.utility) &&
                (!input.status || meter.status === input.status),
            )
            .sort((a, b) => a.code.localeCompare(b.code));
          const start = (input.page - 1) * input.pageSize;

          return {
            items: rows.slice(start, start + input.pageSize).map((meter) => ({
              id: meter.id,
              code: meter.code,
              serial: meter.serial,
              utility: meter.utility,
              unit: unitOf(meter.utility),
              status: meter.status,
              roomId: meter.roomId,
              roomCode: roomCode(meter.roomId),
              latestReadingDate: official(meter)?.readingDate ?? null,
              latestReadingValue: official(meter)?.value ?? null,
              version: meter.version,
            })),
            totalCount: rows.length,
            page: input.page,
            pageSize: input.pageSize,
          };
        });
      },
    ),
    http.get(
      `*${apiRoutes.meters.detail(':propertyId', ':meterId')}`,
      ({ request, params }) =>
        execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'billing.read');
          const meter = meterOf(propertyId, String(params.meterId));

          return {
            id: meter.id,
            propertyId,
            code: meter.code,
            serial: meter.serial,
            note: meter.note,
            utility: meter.utility,
            unit: unitOf(meter.utility),
            status: meter.status,
            roomId: meter.roomId,
            roomCode: roomCode(meter.roomId),
            replacesMeterId: meter.replacesMeterId,
            replacedByMeterId: meter.replacedByMeterId,
            readings: meter.readings,
            version: meter.version,
          };
        }),
    ),
    http.post(
      `*${apiRoutes.meters.collection(':propertyId')}`,
      async ({ request, params }) => {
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

          const input = validate(meterCreateSchema, JSON.parse(text));
          if (
            !mockRooms.some(
              (room) =>
                room.id === input.roomId && room.propertyId === propertyId,
            )
          )
            return fail(400, 'validation_failed', {
              RoomId: ['The Room is not in this Property.'],
            });
          unique(propertyId, input.code, input.serial);
          if (occupied(propertyId, input.roomId, input.utility))
            return fail(409, 'lifecycle_conflict');
          const meter: StoredMeter = {
            id: crypto.randomUUID(),
            propertyId,
            roomId: input.roomId,
            code: input.code,
            serial: input.serial,
            note: input.note,
            utility: input.utility,
            status: 'active',
            replacesMeterId: null,
            replacedByMeterId: null,
            readings: [
              reading(
                'initial',
                input.initialReadingDate,
                input.initialReadingValue,
              ),
            ],
            version: 1,
          };
          mockMeters.push(meter);
          const response = meterChanged(meter);
          receipts.set(key, { body: text, response });

          return response;
        }, 201);
      },
    ),
    http.put(
      `*${apiRoutes.meters.detail(':propertyId', ':meterId')}`,
      async ({ request, params }) => {
        const body: unknown = await request.json();

        return execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'billing.manage');
          const meter = meterOf(propertyId, String(params.meterId));
          const input = validate(meterUpdateSchema, body);
          stale(meter, input.version);
          unique(propertyId, input.code, input.serial, meter);

          if (
            meter.code !== input.code ||
            meter.serial !== input.serial ||
            meter.note !== input.note
          ) {
            Object.assign(meter, {
              code: input.code,
              serial: input.serial,
              note: input.note,
            });
            bump(meter);
          }

          return meterChanged(meter);
        });
      },
    ),
    http.put(
      `*${apiRoutes.meters.status(':propertyId', ':meterId')}`,
      async ({ request, params }) => {
        const body: unknown = await request.json();

        return execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'billing.manage');
          const meter = meterOf(propertyId, String(params.meterId));
          const input = validate(meterStatusSchema, body);
          stale(meter, input.version);
          if (meter.status === 'replaced')
            return fail(409, 'lifecycle_conflict');
          const next = input.isActive ? 'active' : 'inactive';

          if (meter.status !== next) {
            if (
              input.isActive &&
              occupied(propertyId, meter.roomId, meter.utility)
            )
              return fail(409, 'lifecycle_conflict');
            meter.status = next;
            bump(meter);
          }

          return meterChanged(meter);
        });
      },
    ),
    http.post(
      `*${apiRoutes.meters.replace(':propertyId', ':meterId')}`,
      async ({ request, params }) => {
        const body: unknown = await request.json();

        return execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'billing.manage');
          const old = meterOf(propertyId, String(params.meterId));
          const input = validate(meterReplaceSchema, body);
          stale(old, input.version);
          if (old.status !== 'active') return fail(409, 'lifecycle_conflict');
          const last = official(old);
          if (last && input.finalReadingValue < last.value)
            return fail(400, 'validation_failed', {
              FinalReadingValue: ['Below the latest reading.'],
            });
          unique(propertyId, input.code, input.serial);
          const meter: StoredMeter = {
            id: crypto.randomUUID(),
            propertyId,
            roomId: old.roomId,
            code: input.code,
            serial: input.serial,
            note: input.note,
            utility: old.utility,
            status: 'active',
            replacesMeterId: old.id,
            replacedByMeterId: null,
            readings: [
              reading(
                'replacement_in',
                input.replacementDate,
                input.initialReadingValue,
              ),
            ],
            version: 1,
          };
          old.readings.push(
            reading(
              'replacement_out',
              input.replacementDate,
              input.finalReadingValue,
            ),
          );
          old.status = 'replaced';
          old.replacedByMeterId = meter.id;
          bump(old);
          mockMeters.push(meter);

          return meterChanged(meter);
        }, 201);
      },
    ),
  ];

  const shift = (date: string, days: number) => {
    const [year, month, day] = date.split('-').map(Number);

    return new Date(Date.UTC(year, month - 1, day + days))
      .toISOString()
      .slice(0, 10);
  };

  const periodView = (period: StoredPeriod) => ({
    id: period.id,
    propertyId: period.propertyId,
    code: period.code,
    startDate: period.startDate,
    endDate: period.endDate,
    status: period.status,
    readingWindowStart: shift(period.endDate, -5),
    readingWindowEnd: shift(period.endDate, 5),
    version: period.version,
  });

  const periodOf = (propertyId: string, periodId: string) =>
    mockPeriods.find(
      (period) => period.id === periodId && period.propertyId === propertyId,
    ) ?? fail(404, 'resource_not_found');

  const periodicOf = (meter: StoredMeter, period: StoredPeriod) =>
    meter.readings.find(
      (reading) =>
        reading.billingPeriodId === period.id &&
        reading.context === 'periodic' &&
        reading.status === 'official',
    );

  /** The latest official reading other than `except`, by date. */
  const previousOf = (meter: StoredMeter, except?: StoredReading) =>
    meter.readings
      .filter((reading) => reading.status === 'official' && reading !== except)
      .sort((a, b) => a.readingDate.localeCompare(b.readingDate))
      .at(-1);

  const periodHandlers = [
    http.get(
      `*${apiRoutes.billingPeriods.collection(':propertyId')}`,
      ({ request, params }) =>
        execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'billing.read');
          const url = new URL(request.url);
          const page = Number(url.searchParams.get('page') ?? 1);
          const pageSize = Number(url.searchParams.get('pageSize') ?? 20);
          const rows = mockPeriods
            .filter((period) => period.propertyId === propertyId)
            .sort((a, b) => b.startDate.localeCompare(a.startDate));

          return {
            items: rows
              .slice((page - 1) * pageSize, page * pageSize)
              .map(periodView),
            totalCount: rows.length,
            page,
            pageSize,
          };
        }),
    ),
    http.post(
      `*${apiRoutes.billingPeriods.collection(':propertyId')}`,
      async ({ request, params }) => {
        const propertyId = String(params.propertyId);
        const text = await request.text();

        return execute(() => {
          authorize(request, propertyId, 'billing.manage');
          const key = request.headers.get('Idempotency-Key');
          if (!key) return fail(400, 'validation_failed');
          const replay = receipts.get(key);
          if (replay) return replay.response;
          const input = validate(periodOpenSchema, JSON.parse(text));
          const mine = mockPeriods
            .filter((period) => period.propertyId === propertyId)
            .sort((a, b) => b.startDate.localeCompare(a.startDate));
          let startDate: string;

          if (!mine.length) {
            if (!input.startDate)
              return fail(400, 'validation_failed', {
                StartDate: ['A start date is required.'],
              });
            if (input.startDate > businessToday())
              return fail(409, 'lifecycle_conflict');
            startDate = input.startDate;
          } else {
            startDate = nextDay(mine[0]!.endDate);
            if (startDate > businessToday())
              return fail(409, 'lifecycle_conflict');
          }

          const period: StoredPeriod = {
            id: crypto.randomUUID(),
            propertyId,
            code: startDate.slice(0, 7),
            startDate,
            endDate: monthEnd(startDate),
            status: 'open',
            version: 1,
          };
          mockPeriods.push(period);
          const response = periodView(period);
          receipts.set(key, { body: text, response });

          return response;
        }, 201);
      },
    ),
    http.get(
      `*${apiRoutes.billingPeriods.readingSheet(':propertyId', ':periodId')}`,
      ({ request, params }) =>
        execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'billing.read');
          const period = periodOf(propertyId, String(params.periodId));
          const rows = mockMeters
            .filter(
              (meter) =>
                meter.propertyId === propertyId && meter.status === 'active',
            )
            .sort((a, b) => a.code.localeCompare(b.code))
            .map((meter) => {
              const own = periodicOf(meter, period);
              const previous = previousOf(meter, own);
              const required = !(period.notRequired ?? []).includes(meter.id);

              return {
                meterId: meter.id,
                meterCode: meter.code,
                utility: meter.utility,
                unit: unitOf(meter.utility),
                roomId: meter.roomId,
                roomCode: roomCode(meter.roomId),
                required,
                previousReadingDate: previous?.readingDate ?? null,
                previousValue: previous?.value ?? null,
                readingId: own?.id ?? null,
                readingDate: own?.readingDate ?? null,
                value: own?.value ?? null,
                consumption:
                  own && previous ? own.value - previous.value : null,
              };
            });

          return {
            period: periodView(period),
            missingCount: rows.filter(
              (row) => row.required && row.readingId === null,
            ).length,
            rows,
          };
        }),
    ),
    http.post(
      `*${apiRoutes.billingPeriods.readings(':propertyId', ':periodId')}`,
      async ({ request, params }) => {
        const body: unknown = await request.json();

        return execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'billing.manage');
          const period = periodOf(propertyId, String(params.periodId));
          if (period.status !== 'open') return fail(409, 'lifecycle_conflict');
          const input = validate(readingsRecordSchema, body);
          const view = periodView(period);
          const recorded: { meterId: string; readingId: string }[] = [];
          const rejected: {
            meterId: string;
            reason: string;
            message: string;
          }[] = [];
          const seen = new Set<string>();

          for (const row of input.readings) {
            const reject = (reason: string) =>
              rejected.push({ meterId: row.meterId, reason, message: reason });
            const meter = mockMeters.find(
              (candidate) =>
                candidate.id === row.meterId &&
                candidate.propertyId === propertyId,
            );

            if (!meter) reject('meter_not_found');
            else if (seen.has(meter.id)) reject('repeated_in_request');
            else if (meter.status !== 'active') reject('meter_not_active');
            else if (periodicOf(meter, period)) reject('already_recorded');
            else if (
              row.readingDate < view.readingWindowStart ||
              row.readingDate > view.readingWindowEnd ||
              row.readingDate > businessToday()
            )
              reject('date_invalid');
            else if ((previousOf(meter)?.value ?? 0) > row.value)
              reject('value_invalid');
            else {
              const reading: StoredReading = {
                id: crypto.randomUUID(),
                context: 'periodic',
                readingDate: row.readingDate,
                value: row.value,
                status: 'official',
                recordedAt: new Date().toISOString(),
                billingPeriodId: period.id,
              };
              meter.readings.push(reading);
              recorded.push({ meterId: meter.id, readingId: reading.id });
            }

            seen.add(row.meterId);
          }

          return { recorded, rejected };
        });
      },
    ),
    http.post(
      `*${apiRoutes.meterReadings.correct(':propertyId', ':readingId')}`,
      async ({ request, params }) => {
        const body: unknown = await request.json();

        return execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'billing.manage');
          const meter = mockMeters.find(
            (candidate) =>
              candidate.propertyId === propertyId &&
              candidate.readings.some(
                (reading) => reading.id === String(params.readingId),
              ),
          );
          if (!meter) return fail(404, 'resource_not_found');
          const old = meter.readings.find(
            (reading) => reading.id === String(params.readingId),
          )!;
          const period = mockPeriods.find(
            (candidate) => candidate.id === old.billingPeriodId,
          );
          if (
            old.context !== 'periodic' ||
            old.status !== 'official' ||
            period?.status !== 'open'
          )
            return fail(409, 'lifecycle_conflict');
          const input = validate(readingCorrectSchema, body);
          if ((previousOf(meter, old)?.value ?? 0) > input.value)
            return fail(400, 'validation_failed', {
              Value: ['Below the previous reading.'],
            });
          const reading: StoredReading = {
            id: crypto.randomUUID(),
            context: 'periodic',
            readingDate: input.readingDate,
            value: input.value,
            status: 'official',
            recordedAt: new Date().toISOString(),
            billingPeriodId: period.id,
            reason: input.reason,
          };
          old.status = 'superseded';
          old.supersededById = reading.id;
          meter.readings.push(reading);

          return {
            id: reading.id,
            meterId: meter.id,
            meterCode: meter.code,
            context: reading.context,
            readingDate: reading.readingDate,
            value: reading.value,
            status: reading.status,
            billingPeriodId: period.id,
            reason: input.reason,
            supersededById: null,
            recordedAt: reading.recordedAt,
          };
        }, 201);
      },
    ),
  ];

  const chargesView = (period: StoredPeriod) => {
    const contracts = (mockCharges[period.id] ?? []).map((contract) => ({
      ...contract,
      total: contract.charges.reduce((sum, line) => sum + line.amount, 0),
    }));

    return {
      billingPeriodId: period.id,
      code: period.code,
      status: period.status,
      blockerCount: contracts.reduce(
        (sum, contract) => sum + contract.blockers.length,
        0,
      ),
      total: contracts.reduce((sum, contract) => sum + contract.total, 0),
      contracts,
    };
  };

  const setQuantity = (
    contract: StoredContractCharges,
    serviceId: string,
    quantity: number,
  ) => {
    const line = contract.charges.find((item) => item.serviceId === serviceId);

    if (line) {
      line.quantity = quantity;
      line.amount = quantity * (line.unitPrice ?? 0);
    }
  };

  const contractOf = (period: StoredPeriod, contractId: string) =>
    (mockCharges[period.id] ?? []).find(
      (contract) => contract.contractId === contractId,
    ) ?? fail(404, 'resource_not_found');

  const chargeHandlers = [
    http.get(
      `*${apiRoutes.billingPeriods.charges(':propertyId', ':periodId')}`,
      ({ request, params }) =>
        execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'billing.read');

          return chargesView(periodOf(propertyId, String(params.periodId)));
        }),
    ),
    http.post(
      `*${apiRoutes.billingPeriods.usages(':propertyId', ':periodId')}`,
      async ({ request, params }) => {
        const body: unknown = await request.json();

        return execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'billing.manage');
          const period = periodOf(propertyId, String(params.periodId));
          if (period.status !== 'open') return fail(409, 'lifecycle_conflict');
          const input = validate(usageRecordSchema, body);
          const contract = contractOf(period, input.contractId);
          if (contract.finalized) return fail(409, 'lifecycle_conflict');
          if (
            contract.usages.some((usage) => usage.serviceId === input.serviceId)
          )
            return fail(409, 'duplicate_resource');
          const usage = {
            id: crypto.randomUUID(),
            serviceId: input.serviceId,
            quantity: input.quantity,
          };
          contract.usages.push(usage);
          setQuantity(contract, input.serviceId, input.quantity);

          return {
            ...usage,
            contractId: contract.contractId,
            status: 'official',
            reason: null,
          };
        }, 201);
      },
    ),
    http.post(
      `*${apiRoutes.billingPeriods.usageCorrect(':propertyId', ':periodId', ':usageId')}`,
      async ({ request, params }) => {
        const body: unknown = await request.json();

        return execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'billing.manage');
          const period = periodOf(propertyId, String(params.periodId));
          if (period.status !== 'open') return fail(409, 'lifecycle_conflict');
          const input = validate(usageCorrectSchema, body);
          const contract = (mockCharges[period.id] ?? []).find((candidate) =>
            candidate.usages.some((usage) => usage.id === params.usageId),
          );
          if (!contract) return fail(404, 'resource_not_found');
          const usage = contract.usages.find(
            (item) => item.id === params.usageId,
          )!;
          usage.id = crypto.randomUUID();
          usage.quantity = input.quantity;
          setQuantity(contract, usage.serviceId, input.quantity);

          return {
            ...usage,
            contractId: contract.contractId,
            status: 'official',
            reason: input.reason,
          };
        }, 201);
      },
    ),
    http.post(
      `*${apiRoutes.billingPeriods.finalize(':propertyId', ':periodId')}`,
      async ({ request, params }) => {
        const body: unknown = await request.json();

        return execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'billing.manage');
          const period = periodOf(propertyId, String(params.periodId));
          stale(period, validate(periodFinalizeSchema, body).version);
          const earlierOpen = mockPeriods.some(
            (other) =>
              other.propertyId === propertyId &&
              other.status === 'open' &&
              other.startDate < period.startDate,
          );
          if (
            period.status !== 'open' ||
            businessToday() <= period.endDate ||
            earlierOpen ||
            chargesView(period).blockerCount > 0
          )
            return fail(409, 'lifecycle_conflict');
          period.status = 'finalized';
          bump(period);
          for (const contract of mockCharges[period.id] ?? [])
            contract.finalized = true;

          return chargesView(period);
        });
      },
    ),
    http.post(
      `*${apiRoutes.billingPeriods.finalizeContract(':propertyId', ':periodId', ':contractId')}`,
      ({ request, params }) =>
        execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'billing.manage');
          const period = periodOf(propertyId, String(params.periodId));
          const contract = contractOf(period, String(params.contractId));
          if (
            period.status !== 'open' ||
            contract.finalized ||
            contract.actualEndDate === null ||
            contract.blockers.length > 0
          )
            return fail(409, 'lifecycle_conflict');
          contract.finalized = true;

          return chargesView(period);
        }),
    ),
  ];

  const inEffect = (series: StoredSeries, month: string) =>
    series.versions
      .filter(
        (version) => version.status === 'active' && version.startMonth <= month,
      )
      .sort((a, b) => b.startMonth.localeCompare(a.startMonth))[0];

  const assignmentView = (
    assignment: StoredAssignment,
    service: StoredService,
  ) => ({
    id: assignment.id,
    serviceId: assignment.serviceId,
    startMonth: assignment.startMonth,
    choice: assignment.choice,
    seriesId: assignment.seriesId,
    seriesName:
      service.series.find((series) => series.id === assignment.seriesId)
        ?.name ?? null,
    reason: assignment.reason,
    createdAt: assignment.createdAt,
  });

  const contractServiceHandlers = [
    http.get(
      `*${apiRoutes.contracts.services(':propertyId', ':contractId')}`,
      ({ request, params }) =>
        execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'billing.read');
          const contractId = String(params.contractId);
          const month =
            new URL(request.url).searchParams.get('month') ??
            businessToday().slice(0, 7);
          const services = mockServices
            .filter((service) => service.propertyId === propertyId)
            .sort((a, b) => a.code.localeCompare(b.code));
          const own = mockAssignments
            .filter((assignment) => assignment.contractId === contractId)
            .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

          return {
            month,
            services: services.map((service) => {
              const assignment = own
                .filter(
                  (item) =>
                    item.serviceId === service.id && item.startMonth <= month,
                )
                .sort((a, b) => a.startMonth.localeCompare(b.startMonth))
                .at(-1);
              const series =
                assignment?.choice === 'series'
                  ? service.series.find(
                      (item) => item.id === assignment.seriesId,
                    )
                  : service.series.find((item) => item.isDefault);
              const off = assignment?.choice === 'not_applicable';
              const version =
                off || !series ? undefined : inEffect(series, month);

              return {
                serviceId: service.id,
                serviceCode: service.code,
                serviceName: service.name,
                category: service.category,
                source:
                  assignment && assignment.choice !== 'default'
                    ? 'assignment'
                    : 'default',
                applies: !off && version?.method !== 'not_applicable',
                seriesId: off ? null : series?.id ?? null,
                seriesName: off ? null : series?.name ?? null,
                timing: off ? null : series?.timing ?? null,
                version: version ?? null,
              };
            }),
            assignments: own.map((assignment) =>
              assignmentView(
                assignment,
                services.find(
                  (service) => service.id === assignment.serviceId,
                )!,
              ),
            ),
          };
        }),
    ),
    http.post(
      `*${apiRoutes.contracts.services(':propertyId', ':contractId')}`,
      async ({ request, params }) => {
        const body: unknown = await request.json();

        return execute(() => {
          const propertyId = String(params.propertyId);
          authorize(request, propertyId, 'billing.manage');
          const input = validate(assignmentSetSchema, body);
          const service = serviceOf(propertyId, input.serviceId);
          if (input.seriesId) seriesOf(service, input.seriesId);
          const assignment: StoredAssignment = {
            id: crypto.randomUUID(),
            contractId: String(params.contractId),
            serviceId: input.serviceId,
            startMonth: input.startMonth,
            choice: input.choice,
            seriesId: input.seriesId,
            reason: input.reason,
            createdAt: new Date().toISOString(),
          };
          mockAssignments.push(assignment);

          return assignmentView(assignment, service);
        }, 201);
      },
    ),
  ];

  return [
    ...contractServiceHandlers,
    ...chargeHandlers,
    ...periodHandlers,
    ...meterHandlers,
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
        const series = service.series[0]!;
        const first = input.initialPrice;

        if (first) {
          if (first.method === 'not_applicable')
            return fail(400, 'validation_failed', {
              Method: ['Method does not fit.'],
            });
          checkPrice(service, series, first);
          series.versions.push({
            id: crypto.randomUUID(),
            startMonth: first.startMonth,
            method: first.method,
            unitPrice: first.unitPrice,
            fixedAmount: first.fixedAmount,
            note: null,
            status: 'active',
            version: 1,
          });
        }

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
