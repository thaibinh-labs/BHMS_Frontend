import { api } from '@/lib/api-client';
import { uuidSchema } from '@/lib/api-contracts';
import { apiRoutes } from '@/lib/api-routes';
import { sendCreate } from '@/lib/idempotency';

import {
  contractCreateSchema,
  contractCreatedSchema,
  contractPageSchema,
  contractSchema,
  contractSearchSchema,
  contractParticipantsSchema,
  contractUpdateSchema,
  contractUpdatedSchema,
  contractVersionSchema,
  parseContractResponse,
  type ContractCreate,
  type ContractParticipantsInput,
  type ContractSearchInput,
  type ContractUpdateInput,
} from './contract-contracts';

export const contractsApi = {
  /** POST keeps the holder name out of URLs and access logs. */
  search: async (
    propertyId: string,
    input: ContractSearchInput,
    signal?: AbortSignal,
  ) =>
    parseContractResponse(
      contractPageSchema,
      await api.post<unknown>(
        apiRoutes.contracts.search(uuidSchema.parse(propertyId)),
        contractSearchSchema.parse(input),
        { signal, lossless: true },
      ),
    ),
  detail: async (propertyId: string, id: string, signal?: AbortSignal) =>
    parseContractResponse(
      contractSchema,
      await api.get<unknown>(
        apiRoutes.contracts.detail(
          uuidSchema.parse(propertyId),
          uuidSchema.parse(id),
        ),
        { signal, lossless: true },
      ),
      { id, propertyId },
    ),
  /** Retrying the same body after an unknown outcome resends the same Idempotency-Key. */
  create: async (propertyId: string, input: ContractCreate) =>
    parseContractResponse(
      contractCreatedSchema,
      await sendCreate(
        apiRoutes.contracts.collection(uuidSchema.parse(propertyId)),
        contractCreateSchema.parse(input),
        { lossless: true },
      ),
      { propertyId },
    ),
  /** A full replace guarded by `version`. A stale version is a 409, not a retry. */
  update: async (propertyId: string, id: string, input: ContractUpdateInput) =>
    parseContractResponse(
      contractUpdatedSchema,
      await api.put<unknown>(
        apiRoutes.contracts.detail(
          uuidSchema.parse(propertyId),
          uuidSchema.parse(id),
        ),
        contractUpdateSchema.parse(input),
        { lossless: true },
      ),
      { id, propertyId },
    ),
  saveParticipants: async (
    propertyId: string,
    id: string,
    input: ContractParticipantsInput,
  ) =>
    parseContractResponse(
      contractUpdatedSchema,
      await api.put<unknown>(
        apiRoutes.contracts.participants(
          uuidSchema.parse(propertyId),
          uuidSchema.parse(id),
        ),
        contractParticipantsSchema.parse(input),
        { lossless: true },
      ),
      { id, propertyId },
    ),
  submit: async (propertyId: string, id: string, version: number) =>
    parseContractResponse(
      contractUpdatedSchema,
      await api.post<unknown>(
        apiRoutes.contracts.submit(
          uuidSchema.parse(propertyId),
          uuidSchema.parse(id),
        ),
        contractVersionSchema.parse({ version }),
        { lossless: true },
      ),
      { id, propertyId },
    ),
  revise: async (propertyId: string, id: string, version: number) =>
    parseContractResponse(
      contractUpdatedSchema,
      await api.post<unknown>(
        apiRoutes.contracts.revise(
          uuidSchema.parse(propertyId),
          uuidSchema.parse(id),
        ),
        contractVersionSchema.parse({ version }),
        { lossless: true },
      ),
      { id, propertyId },
    ),
};
