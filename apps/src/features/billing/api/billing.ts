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
