import { api } from '@/lib/api-client';
import { apiRoutes } from '@/lib/api-routes';
import { sendCreate } from '@/lib/idempotency';

import { parseBillingResponse, parseId } from './billing-schema';
import {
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
} from './service-contracts';

const changed = async (request: Promise<unknown>) =>
  parseBillingResponse(serviceChangedSchema, await request);

export const servicesApi = {
  list: async (propertyId: string, signal?: AbortSignal) =>
    parseBillingResponse(
      serviceListSchema,
      await api.get<unknown>(
        apiRoutes.services.collection(parseId(propertyId)),
        {
          signal,
          lossless: true,
        },
      ),
    ),
  /** Retrying the same body after an unknown outcome resends the same Idempotency-Key. */
  create: (propertyId: string, input: ServiceCreate) =>
    changed(
      sendCreate(
        apiRoutes.services.collection(parseId(propertyId)),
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
        apiRoutes.services.detail(parseId(propertyId), parseId(serviceId)),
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
        apiRoutes.services.series(parseId(propertyId), parseId(serviceId)),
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
          parseId(propertyId),
          parseId(serviceId),
          parseId(seriesId),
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
          parseId(propertyId),
          parseId(serviceId),
          parseId(seriesId),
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
          parseId(propertyId),
          parseId(serviceId),
          parseId(seriesId),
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
          parseId(propertyId),
          parseId(serviceId),
          parseId(versionId),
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
          parseId(propertyId),
          parseId(serviceId),
          parseId(versionId),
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
        apiRoutes.services.cancel(
          parseId(propertyId),
          parseId(serviceId),
          parseId(versionId),
        ),
        versionCancelSchema.parse(input),
      ),
    ),
};
