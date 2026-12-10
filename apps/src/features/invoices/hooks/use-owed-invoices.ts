import { useQuery } from '@tanstack/react-query';

import { useSession } from '@/lib/session/session-provider';

import { debtApi } from '../api/debt';
import { invoiceKeys } from '../api/invoice-keys';
import { maxAllocations } from '../api/payment-contracts';

/**
 * The issued invoices of a Contract that still owe money, which a payment can be allocated to.
 * shortcut: reads the first 100, the most one payment takes; page when a Contract owes more.
 */
export const useOwedInvoices = (
  propertyId: string,
  contractId: string | null | undefined,
) => {
  const { actor } = useSession();

  return useQuery({
    queryKey: invoiceKeys.owed(actor, propertyId, contractId ?? null),
    queryFn: ({ signal }) =>
      debtApi.search(
        propertyId,
        { contractId, page: 1, pageSize: maxAllocations },
        signal,
      ),
    enabled: Boolean(contractId),
  });
};
