import { StatusBadge } from '@/components/data-display';
import { useTranslate } from '@/lib/i18n/instance';

import type { InvoiceSummary } from '../api/invoice-contracts';
import {
  invoiceStatusLabel,
  invoiceStatusTone,
  settlementStatusLabel,
  settlementStatusTone,
} from '../lib/invoice-labels';

/** An issued invoice is read by what is still owed; the others by their own status. */
export const InvoiceStatusCell = ({
  invoice,
}: {
  invoice: Pick<InvoiceSummary, 'status' | 'settlementStatus'>;
}) => {
  const t = useTranslate();

  return invoice.status === 'issued' && invoice.settlementStatus ? (
    <StatusBadge
      label={settlementStatusLabel(invoice.settlementStatus, t)}
      tone={settlementStatusTone(invoice.settlementStatus)}
    />
  ) : (
    <StatusBadge
      label={invoiceStatusLabel(invoice.status, t)}
      tone={invoiceStatusTone(invoice.status)}
    />
  );
};
