import { QueryState } from '@/components/states';

import { useOwedInvoices } from '../hooks/use-owed-invoices';

import { AllocationEditor } from './allocation-editor';

/**
 * The allocation editor for the invoices a Contract still owes, with the state of reading
 * them. It fills the `name` field of the dialog form it sits in.
 */
export const OwedAllocations = ({
  propertyId,
  contractId,
  available,
  initial,
  name,
}: {
  propertyId: string;
  contractId: string | null | undefined;
  /** Digits, as typed or as the API gives them. */
  available: string;
  initial?: Record<string, string>;
  name?: string;
}) => {
  const owed = useOwedInvoices(propertyId, contractId);

  return (
    <>
      <QueryState
        pending={owed.isPending}
        error={owed.error}
        retry={() => void owed.refetch()}
      />
      {owed.data && (
        <AllocationEditor
          rows={owed.data.items}
          available={available}
          initial={initial}
          name={name}
        />
      )}
    </>
  );
};
