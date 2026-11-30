import { api } from '@/lib/api-client';
import { uuidSchema } from '@/lib/api-contracts';
import { apiRoutes } from '@/lib/api-routes';
import { sendCreate } from '@/lib/idempotency';

import {
  parseBillingResponse,
  serviceChangedSchema,
  serviceCreateSchema,
  serviceListSchema,
  serviceRenameSchema,
  seriesCreateSchema,
  seriesRenameSchema,
  versionCancelSchema,
  versionCreateSchema,
  versionOnlySchema,
  versionUpdateSchema,
  type ServiceCreate,
  type VersionCreate,
  type VersionUpdate,
} from './billing-contracts';
import {
  periodChargesSchema,
  periodFinalizeSchema,
  serviceUsageSchema,
  usageCorrectSchema,
  usageRecordSchema,
} from './charge-contracts';
import {
  assignmentSchema,
  assignmentSetSchema,
  contractServicesSchema,
  type AssignmentSet,
} from './contract-service-contracts';
import {
  meterChangedSchema,
  meterCreateSchema,
  meterPageSchema,
  meterReplaceSchema,
  meterSchema,
  meterSearchSchema,
  meterStatusSchema,
  meterUpdateSchema,
  type MeterCreate,
  type MeterReplace,
  type MeterSearch,
  type MeterUpdate,
} from './meter-contracts';
import {
  meterReadingRowSchema,
  periodOpenSchema,
  periodPageSchema,
  periodSchema,
  readingCorrectSchema,
  readingSheetSchema,
  readingsRecordSchema,
  readingsResultSchema,
  type ReadingCorrect,
  type ReadingRow,
} from './period-contracts';

const id = (value: string) => uuidSchema.parse(value);

const changed = async (request: Promise<unknown>) =>
  parseBillingResponse(serviceChangedSchema, await request);

export const servicesApi = {
  list: async (propertyId: string, signal?: AbortSignal) =>
    parseBillingResponse(
      serviceListSchema,
      await api.get<unknown>(apiRoutes.services.collection(id(propertyId)), {
        signal,
        lossless: true,
      }),
    ),
  /** Retrying the same body after an unknown outcome resends the same Idempotency-Key. */
  create: (propertyId: string, input: ServiceCreate) =>
    changed(
      sendCreate(
        apiRoutes.services.collection(id(propertyId)),
        serviceCreateSchema.parse(input),
      ),
    ),
  rename: (
    propertyId: string,
    serviceId: string,
    input: { name: string; version: number },
  ) =>
    changed(
      api.put<unknown>(
        apiRoutes.services.detail(id(propertyId), id(serviceId)),
        serviceRenameSchema.parse(input),
      ),
    ),
  addSeries: (
    propertyId: string,
    serviceId: string,
    input: { name: string; timing: string },
  ) =>
    changed(
      api.post<unknown>(
        apiRoutes.services.series(id(propertyId), id(serviceId)),
        seriesCreateSchema.parse(input),
      ),
    ),
  renameSeries: (
    propertyId: string,
    serviceId: string,
    seriesId: string,
    input: { name: string; version: number },
  ) =>
    changed(
      api.put<unknown>(
        apiRoutes.services.seriesDetail(
          id(propertyId),
          id(serviceId),
          id(seriesId),
        ),
        seriesRenameSchema.parse(input),
      ),
    ),
  makeDefault: (
    propertyId: string,
    serviceId: string,
    seriesId: string,
    version: number,
  ) =>
    changed(
      api.post<unknown>(
        apiRoutes.services.seriesDefault(
          id(propertyId),
          id(serviceId),
          id(seriesId),
        ),
        versionOnlySchema.parse({ version }),
      ),
    ),
  addVersion: (
    propertyId: string,
    serviceId: string,
    seriesId: string,
    input: VersionCreate,
  ) =>
    changed(
      api.post<unknown>(
        apiRoutes.services.versions(
          id(propertyId),
          id(serviceId),
          id(seriesId),
        ),
        versionCreateSchema.parse(input),
      ),
    ),
  updateVersion: (
    propertyId: string,
    serviceId: string,
    versionId: string,
    input: VersionUpdate,
  ) =>
    changed(
      api.put<unknown>(
        apiRoutes.services.version(
          id(propertyId),
          id(serviceId),
          id(versionId),
        ),
        versionUpdateSchema.parse(input),
      ),
    ),
  publish: (
    propertyId: string,
    serviceId: string,
    versionId: string,
    version: number,
  ) =>
    changed(
      api.post<unknown>(
        apiRoutes.services.publish(
          id(propertyId),
          id(serviceId),
          id(versionId),
        ),
        versionOnlySchema.parse({ version }),
      ),
    ),
  cancel: (
    propertyId: string,
    serviceId: string,
    versionId: string,
    input: { reason: string; version: number },
  ) =>
    changed(
      api.post<unknown>(
        apiRoutes.services.cancel(id(propertyId), id(serviceId), id(versionId)),
        versionCancelSchema.parse(input),
      ),
    ),
};

export const metersApi = {
  search: async (
    propertyId: string,
    input: MeterSearch,
    signal?: AbortSignal,
  ) =>
    parseBillingResponse(
      meterPageSchema,
      await api.post<unknown>(
        apiRoutes.meters.search(id(propertyId)),
        meterSearchSchema.parse(input),
        { signal, lossless: true },
      ),
    ),
  detail: async (propertyId: string, meterId: string, signal?: AbortSignal) =>
    parseBillingResponse(
      meterSchema,
      await api.get<unknown>(
        apiRoutes.meters.detail(id(propertyId), id(meterId)),
        { signal, lossless: true },
      ),
    ),
  /** Retrying the same body after an unknown outcome resends the same Idempotency-Key. */
  create: async (propertyId: string, input: MeterCreate) =>
    parseBillingResponse(
      meterChangedSchema,
      await sendCreate(
        apiRoutes.meters.collection(id(propertyId)),
        meterCreateSchema.parse(input),
      ),
    ),
  update: async (propertyId: string, meterId: string, input: MeterUpdate) =>
    parseBillingResponse(
      meterChangedSchema,
      await api.put<unknown>(
        apiRoutes.meters.detail(id(propertyId), id(meterId)),
        meterUpdateSchema.parse(input),
      ),
    ),
  setStatus: async (
    propertyId: string,
    meterId: string,
    input: { isActive: boolean; reason: string; version: number },
  ) =>
    parseBillingResponse(
      meterChangedSchema,
      await api.put<unknown>(
        apiRoutes.meters.status(id(propertyId), id(meterId)),
        meterStatusSchema.parse(input),
      ),
    ),
  replace: async (propertyId: string, meterId: string, input: MeterReplace) =>
    parseBillingResponse(
      meterChangedSchema,
      await api.post<unknown>(
        apiRoutes.meters.replace(id(propertyId), id(meterId)),
        meterReplaceSchema.parse(input),
      ),
    ),
};

export const periodsApi = {
  list: async (
    propertyId: string,
    page: number,
    pageSize: number,
    signal?: AbortSignal,
  ) =>
    parseBillingResponse(
      periodPageSchema,
      await api.get<unknown>(
        apiRoutes.billingPeriods.collection(id(propertyId)),
        {
          params: { page, pageSize },
          signal,
        },
      ),
    ),
  /** Retrying the same body after an unknown outcome resends the same Idempotency-Key. */
  open: async (propertyId: string, startDate?: string) =>
    parseBillingResponse(
      periodSchema,
      await sendCreate(
        apiRoutes.billingPeriods.collection(id(propertyId)),
        periodOpenSchema.parse(startDate ? { startDate } : {}),
      ),
    ),
  sheet: async (propertyId: string, periodId: string, signal?: AbortSignal) =>
    parseBillingResponse(
      readingSheetSchema,
      await api.get<unknown>(
        apiRoutes.billingPeriods.readingSheet(id(propertyId), id(periodId)),
        { signal, lossless: true },
      ),
    ),
  /** Valid rows are saved together; each invalid row comes back on its own. */
  record: async (propertyId: string, periodId: string, rows: ReadingRow[]) =>
    parseBillingResponse(
      readingsResultSchema,
      await api.post<unknown>(
        apiRoutes.billingPeriods.readings(id(propertyId), id(periodId)),
        readingsRecordSchema.parse({ readings: rows }),
      ),
    ),
  correct: async (
    propertyId: string,
    readingId: string,
    input: ReadingCorrect,
  ) =>
    parseBillingResponse(
      meterReadingRowSchema,
      await api.post<unknown>(
        apiRoutes.meterReadings.correct(id(propertyId), id(readingId)),
        readingCorrectSchema.parse(input),
        { lossless: true },
      ),
    ),
};

export const chargesApi = {
  period: async (propertyId: string, periodId: string, signal?: AbortSignal) =>
    parseBillingResponse(
      periodChargesSchema,
      await api.get<unknown>(
        apiRoutes.billingPeriods.charges(id(propertyId), id(periodId)),
        { signal, lossless: true },
      ),
    ),
  recordUsage: async (
    propertyId: string,
    periodId: string,
    input: { contractId: string; serviceId: string; quantity: string },
  ) =>
    parseBillingResponse(
      serviceUsageSchema,
      await api.post<unknown>(
        apiRoutes.billingPeriods.usages(id(propertyId), id(periodId)),
        usageRecordSchema.parse(input),
        { lossless: true },
      ),
    ),
  correctUsage: async (
    propertyId: string,
    periodId: string,
    usageId: string,
    input: { quantity: string; reason: string },
  ) =>
    parseBillingResponse(
      serviceUsageSchema,
      await api.post<unknown>(
        apiRoutes.billingPeriods.usageCorrect(
          id(propertyId),
          id(periodId),
          id(usageId),
        ),
        usageCorrectSchema.parse(input),
        { lossless: true },
      ),
    ),
  /** All-or-nothing on the server; a stale `version` is a 409, not a retry. */
  finalize: async (propertyId: string, periodId: string, version: number) =>
    parseBillingResponse(
      periodChargesSchema,
      await api.post<unknown>(
        apiRoutes.billingPeriods.finalize(id(propertyId), id(periodId)),
        periodFinalizeSchema.parse({ version }),
        { lossless: true },
      ),
    ),
  finalizeContract: async (
    propertyId: string,
    periodId: string,
    contractId: string,
  ) =>
    parseBillingResponse(
      periodChargesSchema,
      await api.post<unknown>(
        apiRoutes.billingPeriods.finalizeContract(
          id(propertyId),
          id(periodId),
          id(contractId),
        ),
        {},
        { lossless: true },
      ),
    ),
};

/** Which price series a Contract uses for each service, month by month. */
export const contractServicesApi = {
  get: async (
    propertyId: string,
    contractId: string,
    month: string,
    signal?: AbortSignal,
  ) =>
    parseBillingResponse(
      contractServicesSchema,
      await api.get<unknown>(
        apiRoutes.contracts.services(id(propertyId), id(contractId)),
        { params: { month }, signal, lossless: true },
      ),
    ),
  assign: async (
    propertyId: string,
    contractId: string,
    input: AssignmentSet,
  ) =>
    parseBillingResponse(
      assignmentSchema,
      await api.post<unknown>(
        apiRoutes.contracts.services(id(propertyId), id(contractId)),
        assignmentSetSchema.parse(input),
      ),
    ),
};
