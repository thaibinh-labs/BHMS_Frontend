import type { Contract } from '../api/contract-contracts';

/** Inputs are strings; the schema turns blanks into null and numbers for the request. */
export type ContractFormValues = {
  roomId: string;
  startDate: string;
  plannedEndDate: string;
  primaryContractHolderTenantId: string;
  rentAmount: string;
  billingDay: string;
  chargeStartBasis: string;
  agreedDepositAmount: string;
  textTerms: string;
  note: string;
  /** Set when editing a stored Contract: the update schema requires it, no input shows it. */
  version?: number;
};

export const blankValues: ContractFormValues = {
  roomId: '',
  startDate: '',
  plannedEndDate: '',
  primaryContractHolderTenantId: '',
  rentAmount: '',
  billingDay: '',
  chargeStartBasis: '',
  agreedDepositAmount: '',
  textTerms: '',
  note: '',
};

/** Contract field names to form fields. An unmapped field becomes a form-level message. */
export const serverFields: Record<string, keyof ContractFormValues> = {
  RoomId: 'roomId',
  StartDate: 'startDate',
  PlannedEndDate: 'plannedEndDate',
  PrimaryContractHolderTenantId: 'primaryContractHolderTenantId',
  RentAmount: 'rentAmount',
  BillingDay: 'billingDay',
  ChargeStartBasis: 'chargeStartBasis',
  AgreedDepositAmount: 'agreedDepositAmount',
  TextTerms: 'textTerms',
  Note: 'note',
};

/** The terms form starts from the stored Contract. */
export const contractFormValues = (contract: Contract): ContractFormValues => ({
  roomId: contract.roomId,
  startDate: contract.startDate,
  plannedEndDate: contract.plannedEndDate ?? '',
  primaryContractHolderTenantId: '',
  rentAmount: contract.terms.rentAmount,
  billingDay: contract.terms.billingDay?.toString() ?? '',
  chargeStartBasis: contract.terms.chargeStartBasis ?? '',
  agreedDepositAmount: contract.terms.agreedDepositAmount ?? '',
  textTerms: contract.terms.textTerms ?? '',
  note: contract.terms.note ?? '',
  version: contract.version,
});
