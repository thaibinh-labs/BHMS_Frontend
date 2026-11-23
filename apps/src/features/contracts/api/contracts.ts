import { api } from '@/lib/api-client';
import { uuidSchema } from '@/lib/api-contracts';
import { apiRoutes } from '@/lib/api-routes';
import { readAsArrayBuffer } from '@/lib/files/file-io';
import { sendCreate } from '@/lib/idempotency';

import {
  attachmentFileProblem,
  attachmentSchema,
  contractCreateSchema,
  contractActivateSchema,
  contractCancelSchema,
  contractCloseSchema,
  contractCreatedSchema,
  contractMoveInSchema,
  contractPageSchema,
  contractSchema,
  contractSearchSchema,
  contractParticipantsSchema,
  contractUpdateSchema,
  contractUpdatedSchema,
  contractVersionSchema,
  depositPageSchema,
  depositRecordSchema,
  depositRecordedSchema,
  depositSearchSchema,
  depositVoidSchema,
  parseContractResponse,
  type ContractActivateInput,
  type ContractCancelInput,
  type ContractCloseInput,
  type ContractCreate,
  type ContractMoveInInput,
  type ContractParticipantsInput,
  type ContractSearchInput,
  type ContractUpdateInput,
  type DepositRecordInput,
  type DepositSearchInput,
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
  /** The same body after an unknown outcome resends the same Idempotency-Key. */
  recordDeposit: async (
    propertyId: string,
    id: string,
    input: DepositRecordInput,
  ) =>
    parseContractResponse(
      depositRecordedSchema,
      await sendCreate(
        apiRoutes.contracts.deposits(
          uuidSchema.parse(propertyId),
          uuidSchema.parse(id),
        ),
        depositRecordSchema.parse(input),
        { lossless: true },
      ),
      { contractId: id },
    ),
  voidDeposit: async (
    propertyId: string,
    id: string,
    depositId: string,
    input: { reason: string },
  ) =>
    parseContractResponse(
      contractUpdatedSchema,
      await api.post<unknown>(
        apiRoutes.contracts.voidDeposit(
          uuidSchema.parse(propertyId),
          uuidSchema.parse(id),
          uuidSchema.parse(depositId),
        ),
        depositVoidSchema.parse(input),
        { lossless: true },
      ),
      { id, propertyId },
    ),
  searchDeposits: async (
    propertyId: string,
    input: DepositSearchInput,
    signal?: AbortSignal,
  ) =>
    parseContractResponse(
      depositPageSchema,
      await api.post<unknown>(
        apiRoutes.deposits.search(uuidSchema.parse(propertyId)),
        depositSearchSchema.parse(input),
        { signal, lossless: true },
      ),
    ),
  /** The file is the raw request body; the server judges the bytes, not the name or type. */
  addAttachment: async (propertyId: string, id: string, file: File) => {
    if (attachmentFileProblem(file))
      throw new Error('Invalid attachment file.');

    return parseContractResponse(
      attachmentSchema,
      await api.post<unknown>(
        apiRoutes.contracts.attachments(
          uuidSchema.parse(propertyId),
          uuidSchema.parse(id),
        ),
        await readAsArrayBuffer(file),
        {
          headers: { 'Content-Type': 'application/octet-stream' },
          lossless: true,
        },
      ),
    );
  },
  removeAttachment: async (
    propertyId: string,
    id: string,
    attachmentId: string,
  ) =>
    parseContractResponse(
      attachmentSchema,
      await api.delete<unknown>(
        apiRoutes.contracts.attachment(
          uuidSchema.parse(propertyId),
          uuidSchema.parse(id),
          uuidSchema.parse(attachmentId),
        ),
        { lossless: true },
      ),
    ),
  /** The file's data. A plain link would carry no bearer token. */
  downloadAttachment: (
    propertyId: string,
    id: string,
    attachmentId: string,
    signal?: AbortSignal,
  ) =>
    api.download(
      apiRoutes.contracts.attachment(
        uuidSchema.parse(propertyId),
        uuidSchema.parse(id),
        uuidSchema.parse(attachmentId),
      ),
      { signal },
    ),
  activate: async (
    propertyId: string,
    id: string,
    input: ContractActivateInput,
  ) =>
    parseContractResponse(
      contractUpdatedSchema,
      await api.post<unknown>(
        apiRoutes.contracts.activate(
          uuidSchema.parse(propertyId),
          uuidSchema.parse(id),
        ),
        contractActivateSchema.parse(input),
        { lossless: true },
      ),
      { id, propertyId },
    ),
  moveIn: async (propertyId: string, id: string, input: ContractMoveInInput) =>
    parseContractResponse(
      contractUpdatedSchema,
      await api.post<unknown>(
        apiRoutes.contracts.moveIn(
          uuidSchema.parse(propertyId),
          uuidSchema.parse(id),
        ),
        contractMoveInSchema.parse(input),
        { lossless: true },
      ),
      { id, propertyId },
    ),
  cancel: async (propertyId: string, id: string, input: ContractCancelInput) =>
    parseContractResponse(
      contractUpdatedSchema,
      await api.post<unknown>(
        apiRoutes.contracts.cancel(
          uuidSchema.parse(propertyId),
          uuidSchema.parse(id),
        ),
        contractCancelSchema.parse(input),
        { lossless: true },
      ),
      { id, propertyId },
    ),
  close: async (propertyId: string, id: string, input: ContractCloseInput) =>
    parseContractResponse(
      contractUpdatedSchema,
      await api.post<unknown>(
        apiRoutes.contracts.close(
          uuidSchema.parse(propertyId),
          uuidSchema.parse(id),
        ),
        contractCloseSchema.parse(input),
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
