import { api } from '@/lib/api-client';
import { apiRoutes } from '@/lib/api-routes';

import { parseBillingResponse, parseId } from './billing-schema';
import {
  assignmentSchema,
  assignmentSetSchema,
  contractServicesSchema,
  type AssignmentSet,
} from './contract-service-contracts';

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
        apiRoutes.contracts.services(parseId(propertyId), parseId(contractId)),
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
        apiRoutes.contracts.services(parseId(propertyId), parseId(contractId)),
        assignmentSetSchema.parse(input),
      ),
    ),
};
