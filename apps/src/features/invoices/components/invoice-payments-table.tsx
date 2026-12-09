import { Link } from 'react-router';

import { DataTable } from '@/components/data-display';
import { formatInstant, formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';

import type { Invoice } from '../api/invoice-contracts';
import { paymentDetailHref } from '../lib/invoice-links';

const linkClass = 'text-primary underline-offset-4 hover:underline';

/** The payments that paid the invoice, with the allocations taken back crossed out. */
export const InvoicePaymentsTable = ({
  propertyId,
  invoice,
}: {
  propertyId: string;
  invoice: Invoice;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const { can } = usePropertyContext();

  if (!invoice.allocations.length) return null;

  return (
    <section className="space-y-form">
      <h2 className="text-section-title">{t('invoices:payments')}</h2>
      <DataTable
        label={t('invoices:payments')}
        data={invoice.allocations}
        getRowId={(allocation) => allocation.id}
        columns={[
          {
            id: 'when',
            header: t('invoices:recordedAt'),
            cell: (allocation) => formatInstant(allocation.createdAt),
          },
          {
            id: 'payment',
            header: t('invoices:payment'),
            cell: (allocation) => (
              <div>
                <p
                  className={
                    allocation.reversed
                      ? 'text-muted-foreground line-through'
                      : undefined
                  }
                >
                  {can('payment.record') ? (
                    <Link
                      className={linkClass}
                      to={paymentDetailHref(propertyId, allocation.paymentId)}
                    >
                      {allocation.paymentCode}
                    </Link>
                  ) : (
                    allocation.paymentCode
                  )}
                </p>
                {allocation.reason && (
                  <p className="text-metadata text-muted-foreground">
                    {allocation.reason}
                  </p>
                )}
              </div>
            ),
          },
          {
            id: 'amount',
            align: 'end',
            header: t('invoices:amount'),
            cell: (allocation) => formatMoney(allocation.amount, language),
          },
        ]}
      />
    </section>
  );
};
