import { api } from '@/lib/api-client';
import { apiRoutes } from '@/lib/api-routes';

import { parseBillingResponse, parseId } from './billing-schema';
import {
  periodChargesSchema,
  periodFinalizeSchema,
  serviceUsageSchema,
  usageCorrectSchema,
  usageRecordSchema,
} from './charge-contracts';

export const chargesApi = {
  period: async (propertyId: string, periodId: string, signal?: AbortSignal) =>
    parseBillingResponse(
      periodChargesSchema,
      await api.get<unknown>(
        apiRoutes.billingPeriods.charges(
          parseId(propertyId),
          parseId(periodId),
        ),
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
        apiRoutes.billingPeriods.usages(parseId(propertyId), parseId(periodId)),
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
          parseId(propertyId),
          parseId(periodId),
          parseId(usageId),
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
        apiRoutes.billingPeriods.finalize(
          parseId(propertyId),
          parseId(periodId),
        ),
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
          parseId(propertyId),
          parseId(periodId),
          parseId(contractId),
        ),
        {},
        { lossless: true },
      ),
    ),
};
