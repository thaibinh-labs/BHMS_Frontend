// @vitest-environment node
import {
  assignmentSchema,
  assignmentSetSchema,
  contractServicesSchema,
} from '@/features/billing/api/contract-service-contracts';
import { apiRoutes as routes } from '@/lib/api-routes';
import { describeOpenApiContract } from '@/testing/openapi-contract';

import {
  attachmentSchema,
  contractActivateSchema,
  contractCancelSchema,
  contractCloseSchema,
  contractCreateSchema,
  contractCreatedSchema,
  contractMoveInSchema,
  contractPageSchema,
  contractParticipantsSchema,
  contractSchema,
  contractSearchSchema,
  contractUpdateSchema,
  contractUpdatedSchema,
  contractVersionSchema,
  depositPageSchema,
  depositRecordSchema,
  depositRecordedSchema,
  depositSearchSchema,
  depositVoidSchema,
} from './contract-contracts';

const property = '{propertyId}',
  contract = '{contractId}',
  attachment = '{attachmentId}';

describeOpenApiContract('contracts', {
  operations: [
    ['post', routes.contracts.collection(property), '201'],
    ['post', routes.contracts.search(property), '200'],
    ['get', routes.contracts.detail(property, contract), '200'],
    ['put', routes.contracts.detail(property, contract), '200'],
    ['put', routes.contracts.participants(property, contract), '200'],
    ['post', routes.contracts.deposits(property, contract), '201'],
    [
      'post',
      routes.contracts.voidDeposit(property, contract, '{depositId}'),
      '200',
    ],
    ['post', routes.contracts.activate(property, contract), '200'],
    ['post', routes.contracts.moveIn(property, contract), '200'],
    ['post', routes.contracts.cancel(property, contract), '200'],
    ['post', routes.contracts.close(property, contract), '200'],
    ['post', routes.contracts.attachments(property, contract), '201'],
    [
      'delete',
      routes.contracts.attachment(property, contract, attachment),
      '200',
    ],
    ['get', routes.contracts.attachment(property, contract, attachment), '200'],
    ['post', routes.contracts.submit(property, contract), '200'],
    ['post', routes.contracts.revise(property, contract), '200'],
    ['post', routes.deposits.search(property), '200'],
    // The Contract's service assignments; Billing owns the adapter and its schemas.
    ['get', `${routes.contracts.detail(property, contract)}/services`, '200'],
    ['post', `${routes.contracts.detail(property, contract)}/services`, '201'],
    // Finalizing one Contract's charges, under its billing period.
    [
      'post',
      `/api/v1/properties/${property}/billing-periods/{billingPeriodId}/contracts/${contract}/finalize`,
      '200',
    ],
  ],
  requests: [
    ['CreateContractRequest', contractCreateSchema],
    ['UpdateContractRequest', contractUpdateSchema],
    ['SearchContractsRequest', contractSearchSchema],
    ['SaveContractParticipantsRequest', contractParticipantsSchema],
    ['ContractVersionRequest', contractVersionSchema],
    ['ActivateContractRequest', contractActivateSchema],
    ['ConfirmMoveInRequest', contractMoveInSchema],
    ['CancelContractRequest', contractCancelSchema],
    ['CloseContractRequest', contractCloseSchema],
    ['RecordDepositRequest', depositRecordSchema],
    ['VoidDepositRequest', depositVoidSchema],
    ['SearchDepositsRequest', depositSearchSchema],
    ['SetContractServiceRequest', assignmentSetSchema],
  ],
  responses: [
    ['ContractCreatedResponse', contractCreatedSchema],
    ['ContractResponse', contractSchema],
    ['ContractUpdatedResponse', contractUpdatedSchema],
    ['PageResponseOfContractSummaryResponse', contractPageSchema],
    ['ContractAttachmentResponse', attachmentSchema],
    ['DepositRecordedResponse', depositRecordedSchema],
    ['PageResponseOfDepositSummaryResponse', depositPageSchema],
    ['ContractServicesResponse', contractServicesSchema],
    ['ServiceAssignmentResponse', assignmentSchema],
  ],
});
