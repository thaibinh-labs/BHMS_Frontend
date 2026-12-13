import * as React from 'react';
import { Link } from 'react-router';

import { Fact, OverviewCard, StatusBadge } from '@/components/data-display';
import { PageShell, backToListAction } from '@/components/layouts';
import { QueryState } from '@/components/states';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { appHref } from '@/config/paths';
import { monthLabel } from '@/lib/business-date';
import { formatDay, formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { useReportReturn } from '@/lib/report-return';

import type { Invoice } from '../api/invoice-contracts';
import { useInvoiceActions } from '../hooks/use-invoice-actions';
import { useInvoiceQuery } from '../hooks/use-invoice-query';
import {
  invoiceStatusLabel,
  invoiceStatusTone,
  settlementStatusLabel,
  settlementStatusTone,
} from '../lib/invoice-labels';
import { invoicesHref } from '../lib/invoice-links';

import { InvoiceDialogs, type InvoiceDialogKind } from './invoice-dialogs';
import { InvoiceLinesTable } from './invoice-lines-table';
import { InvoicePaymentsTable } from './invoice-payments-table';

const linkClass = 'text-primary underline-offset-4 hover:underline';

/**
 * One invoice: what it comes to and what is still owed first, then who it is for, its lines
 * with every adjustment after issue, and what was paid. A draft can still be edited, issued
 * or cancelled; an issued invoice never changes, it is only adjusted.
 */
export const InvoiceDetail = ({
  propertyId,
  invoiceId,
}: {
  propertyId: string;
  invoiceId: string;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const back = useReportReturn(invoicesHref(propertyId));
  const [dialog, setDialog] = React.useState<InvoiceDialogKind>();

  const query = useInvoiceQuery(propertyId, invoiceId);
  const invoice = query.data;
  const actions = useInvoiceActions(propertyId, invoice, setDialog);
  const money = (amount: string) => formatMoney(amount, language);
  const issued = invoice?.status === 'issued';
  const settled = invoice ? BigInt(invoice.outstanding) === 0n : false;

  const title = invoice
    ? invoice.code ?? t('invoices:draftInvoice')
    : t('invoices:invoiceDetails');

  return (
    <PageShell
      title={title}
      headingPresentation="compact"
      headingAccessory={invoice && <Badges invoice={invoice} />}
      contentWidth="wide"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('invoices:invoices'), href: invoicesHref(propertyId) },
        { label: title },
      ]}
      actions={[backToListAction(back, t), ...actions]}
    >
      <QueryState
        pending={query.isPending}
        error={query.error}
        retry={() => void query.refetch()}
      />
      {invoice && (
        <div className="space-y-section">
          {invoice.warnings.length > 0 && (
            <Alert variant="warning">
              <AlertTitle>{t('invoices:chargesNotFinalTitle')}</AlertTitle>
              <AlertDescription>
                {t('invoices:chargesNotFinal', {
                  months: invoice.warnings
                    .map((warning) => monthLabel(warning.month))
                    .join(', '),
                })}
              </AlertDescription>
            </Alert>
          )}
          {invoice.cancelReason && (
            <Alert>
              <AlertTitle>{t('invoices:statusCancelled')}</AlertTitle>
              <AlertDescription>{invoice.cancelReason}</AlertDescription>
            </Alert>
          )}
          <OverviewCard
            label={issued ? t('invoices:outstanding') : t('invoices:total')}
            value={money(issued ? invoice.outstanding : invoice.total)}
            tone={
              invoice.overdue
                ? 'warning'
                : issued && settled
                  ? 'success'
                  : undefined
            }
            note={
              <p className="text-body">
                {t('invoices:dueDate')}:{' '}
                <span className="font-medium">
                  {formatDay(invoice.dueDate)}
                </span>
                {invoice.overdue && (
                  <span className="font-medium text-warning">
                    {' '}
                    · {t('invoices:overdue')}
                  </span>
                )}
              </p>
            }
            stats={
              issued && (
                <>
                  <Fact label={t('invoices:total')}>
                    {money(invoice.total)}
                  </Fact>
                  <Fact label={t('invoices:paidAmount')}>
                    {money(invoice.paid)}
                  </Fact>
                </>
              )
            }
            footnote={
              BigInt(invoice.priorOutstanding) > 0n && (
                <p className="text-metadata text-muted-foreground">
                  {t('invoices:priorOutstanding')}:{' '}
                  <span className="font-medium text-foreground">
                    {money(invoice.priorOutstanding)}
                  </span>
                  . {t('invoices:priorOutstandingHint')}
                </p>
              )
            }
          >
            <Fact label={t('invoices:recipient')}>
              {invoice.recipient.name}
              {(invoice.recipient.phone || invoice.recipient.email) && (
                <span className="block text-metadata font-normal text-muted-foreground">
                  {[invoice.recipient.phone, invoice.recipient.email]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              )}
            </Fact>
            <Fact label={t('invoices:month')}>
              {invoice.isSettlement
                ? t('invoices:settlement')
                : monthLabel(invoice.month)}
            </Fact>
            <Fact label={t('invoices:room')}>
              <Link
                className={linkClass}
                to={appHref('room', { propertyId, roomId: invoice.roomId })}
              >
                {invoice.roomCode}
              </Link>
            </Fact>
            <Fact label={t('invoices:contract')}>
              <Link
                className={linkClass}
                to={appHref(
                  'contract',
                  { contractId: invoice.contractId },
                  { propertyId },
                )}
              >
                {invoice.contractCode}
              </Link>
            </Fact>
            {invoice.issueDate && (
              <Fact label={t('invoices:issueDate')}>
                {formatDay(invoice.issueDate)}
              </Fact>
            )}
            {invoice.note && (
              <Fact label={t('invoices:note')} wide>
                {invoice.note}
              </Fact>
            )}
          </OverviewCard>

          <InvoiceLinesTable invoice={invoice} />
          <InvoicePaymentsTable propertyId={propertyId} invoice={invoice} />
        </div>
      )}
      {invoice && (
        <InvoiceDialogs
          kind={dialog}
          propertyId={propertyId}
          invoice={invoice}
          close={() => setDialog(undefined)}
        />
      )}
    </PageShell>
  );
};

/** Status, what is still owed, overdue, and whether the total was adjusted after issue. */
const Badges = ({ invoice }: { invoice: Invoice }) => {
  const t = useTranslate();

  return (
    <span className="flex flex-wrap gap-2">
      <StatusBadge
        label={invoiceStatusLabel(invoice.status, t)}
        tone={invoiceStatusTone(invoice.status)}
      />
      {invoice.status === 'issued' && invoice.settlementStatus && (
        <StatusBadge
          label={settlementStatusLabel(invoice.settlementStatus, t)}
          tone={settlementStatusTone(invoice.settlementStatus)}
        />
      )}
      {invoice.overdue && (
        <StatusBadge label={t('invoices:overdue')} tone="destructive" />
      )}
      {invoice.adjustments.length > 0 && (
        <StatusBadge label={t('invoices:adjusted')} tone="outline" />
      )}
    </span>
  );
};
