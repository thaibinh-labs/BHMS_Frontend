import { api } from '@/lib/api-client';
import { apiRoutes } from '@/lib/api-routes';
import { sendCreate } from '@/lib/idempotency';

import { parseBillingResponse, parseId } from './billing-schema';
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

export const metersApi = {
  search: async (
    propertyId: string,
    input: MeterSearch,
    signal?: AbortSignal,
  ) =>
    parseBillingResponse(
      meterPageSchema,
      await api.post<unknown>(
        apiRoutes.meters.search(parseId(propertyId)),
        meterSearchSchema.parse(input),
        { signal, lossless: true },
      ),
    ),
  detail: async (propertyId: string, meterId: string, signal?: AbortSignal) =>
    parseBillingResponse(
      meterSchema,
      await api.get<unknown>(
        apiRoutes.meters.detail(parseId(propertyId), parseId(meterId)),
        { signal, lossless: true },
      ),
    ),
  /** Retrying the same body after an unknown outcome resends the same Idempotency-Key. */
  create: async (propertyId: string, input: MeterCreate) =>
    parseBillingResponse(
      meterChangedSchema,
      await sendCreate(
        apiRoutes.meters.collection(parseId(propertyId)),
        meterCreateSchema.parse(input),
      ),
    ),
  update: async (propertyId: string, meterId: string, input: MeterUpdate) =>
    parseBillingResponse(
      meterChangedSchema,
      await api.put<unknown>(
        apiRoutes.meters.detail(parseId(propertyId), parseId(meterId)),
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
        apiRoutes.meters.status(parseId(propertyId), parseId(meterId)),
        meterStatusSchema.parse(input),
      ),
    ),
  replace: async (propertyId: string, meterId: string, input: MeterReplace) =>
    parseBillingResponse(
      meterChangedSchema,
      await api.post<unknown>(
        apiRoutes.meters.replace(parseId(propertyId), parseId(meterId)),
        meterReplaceSchema.parse(input),
      ),
    ),
};
