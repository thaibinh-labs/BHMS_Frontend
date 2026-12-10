import { useQuery } from '@tanstack/react-query';

import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { invoiceKeys } from '../api/invoice-keys';
import { invoicesApi } from '../api/invoices';

/** One invoice, read when the user may read invoices. */
export const useInvoiceQuery = (propertyId: string, invoiceId: string) => {
  const { actor } = useSession();
  const { can } = usePropertyContext();

  return useQuery({
    queryKey: invoiceKeys.invoice(actor, propertyId, invoiceId),
    queryFn: ({ signal }) => invoicesApi.detail(propertyId, invoiceId, signal),
    enabled: can('invoice.read'),
  });
};
