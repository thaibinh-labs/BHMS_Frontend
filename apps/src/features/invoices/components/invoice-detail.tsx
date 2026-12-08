import { useQuery } from '@tanstack/react-query';
import { Ban, HandCoins, Pencil, Scale, Send, XCircle } from 'lucide-react';
import * as React from 'react';
import { Link } from 'react-router';

import {
  DataTable,
  Fact,
  StatusBadge,
  type DataTableColumn,
} from '@/components/data-display';
import { PageShell, backToListAction } from '@/components/layouts';
import { QueryState } from '@/components/states';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { appHref } from '@/config/paths';
import { monthLabel } from '@/lib/business-date';
import { formatDay, formatInstant, formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';
import { cn } from '@/utils/cn';

import { lineKindValues, type Invoice } from '../api/invoice-contracts';
import { invoiceKeys } from '../api/invoice-keys';
import { invoicesApi } from '../api/invoices';
import {
  invoiceStatusLabel,
  invoiceStatusTone,
  lineKindLabel,
  settlementStatusLabel,
  settlementStatusTone,
} from '../lib/invoice-labels';
import {
  invoiceEditHref,
  invoicesHref,
  paymentDetailHref,
} from '../lib/invoice-links';

import { AdjustDialog, CancelIssuedDialog } from './correction-dialogs';
import { CancelDraftDialog, IssueDialog } from './invoice-draft-dialogs';
import { RecordPaymentDialog } from './record-payment-dialog';

type Dialog = 'issue' | 'cancel' | 'pay' | 'adjust' | 'cancel-issued';

/** A line or a later adjustment, read in one table so its amounts add up to the total. */
type Row = {
  id: string;
  kind: string;
  description: React.ReactNode;
  unit: React.ReactNode;
  amount: string;
};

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
  const { actor } = useSession();
  const { can } = usePropertyContext();
  const [dialog, setDialog] = React.useState<Dialog>();

  const query = useQuery({
    queryKey: invoiceKeys.invoice(actor, propertyId, invoiceId),
    queryFn: ({ signal }) => invoicesApi.detail(propertyId, invoiceId, signal),
    enabled: can('invoice.read'),
  });
  const invoice = query.data;
  const money = (amount: string) => formatMoney(amount, language);
  const amount = (value: string) => (
    <span className="block text-right tabular-nums">{money(value)}</span>
  );
  const draft = invoice?.status === 'draft';
  const issued = invoice?.status === 'issued';
  const settled = invoice ? BigInt(invoice.outstanding) === 0n : false;
  const canManage = can('invoice.manage');
  const canPay =
    can('payment.record') &&
    invoice?.status === 'issued' &&
    BigInt(invoice.outstanding) > 0n;
  const canCorrect = can('invoice.correct') && invoice?.status === 'issued';

  const lines: Row[] = invoice
    ? [...invoice.lines]
        .sort(
          (a, b) =>
            lineKindValues.indexOf(a.kind) - lineKindValues.indexOf(b.kind) ||
            a.month.localeCompare(b.month),
        )
        .map((line) => ({
          id: line.id,
          kind: lineKindLabel(line.kind, t),
          description: (
            <>
              <p className="break-words">
                {line.label ?? line.description ?? '—'}
              </p>
              <p className="text-metadata text-muted-foreground">
                {line.chargeableDays !== null && line.daysInMonth !== null
                  ? t('invoices:monthWithDays', {
                      month: monthLabel(line.month),
                      days: line.chargeableDays,
                      total: line.daysInMonth,
                    })
                  : monthLabel(line.month)}
              </p>
              {line.reason && (
                <p className="text-metadata text-muted-foreground">
                  {line.reason}
                </p>
              )}
            </>
          ),
          unit:
            line.unitAmount === null ? (
              '—'
            ) : (
              <span className="block text-right tabular-nums">
                {line.quantity} × {money(line.unitAmount)}
              </span>
            ),
          amount: line.amount,
        }))
        .concat(
          invoice.adjustments.map((adjustment) => ({
            id: adjustment.id,
            kind: t('invoices:adjustments'),
            description: (
              <>
                <p className="break-words">{adjustment.description}</p>
                <p className="text-metadata text-muted-foreground">
                  {adjustment.reason} · {formatInstant(adjustment.createdAt)}
                </p>
              </>
            ),
            unit: '—',
            amount: adjustment.amount,
          })),
        )
    : [];

  const lineColumns: DataTableColumn<Row>[] = [
    { id: 'kind', header: t('invoices:lineKind'), cell: (row) => row.kind },
    {
      id: 'description',
      header: t('invoices:description'),
      cell: (row) => <div className="min-w-0">{row.description}</div>,
    },
    { id: 'unit', header: t('invoices:unitAmount'), cell: (row) => row.unit },
    {
      id: 'amount',
      header: t('invoices:amount'),
      cell: (row) => amount(row.amount),
    },
  ];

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
      actions={[
        backToListAction(invoicesHref(propertyId), t),
        ...(invoice && draft && canManage
          ? [
              {
                id: 'issue',
                kind: 'command' as const,
                label: t('invoices:issueInvoice'),
                shortLabel: t('invoices:issue'),
                icon: <Send aria-hidden="true" />,
                priority: 'primary' as const,
                onSelect: () => setDialog('issue'),
              },
              {
                id: 'edit',
                kind: 'link' as const,
                label: t('invoices:editDraft'),
                shortLabel: t('invoices:edit'),
                icon: <Pencil aria-hidden="true" />,
                to: invoiceEditHref(propertyId, invoice.id),
              },
              {
                id: 'cancel',
                kind: 'command' as const,
                label: t('invoices:cancelDraft'),
                icon: <Ban aria-hidden="true" />,
                tone: 'destructive' as const,
                placement: 'overflow' as const,
                onSelect: () => setDialog('cancel'),
              },
            ]
          : []),
        ...(canPay
          ? [
              {
                id: 'record-payment',
                kind: 'command' as const,
                label: t('invoices:recordPayment'),
                shortLabel: t('invoices:recordPayment'),
                icon: <HandCoins aria-hidden="true" />,
                priority: 'primary' as const,
                onSelect: () => setDialog('pay'),
              },
            ]
          : []),
        ...(canCorrect
          ? [
              {
                id: 'adjust',
                kind: 'command' as const,
                label: t('invoices:adjustInvoice'),
                icon: <Scale aria-hidden="true" />,
                placement: 'overflow' as const,
                onSelect: () => setDialog('adjust'),
              },
              // Only an invoice with nothing paid and no adjustment can be cancelled.
              ...(BigInt(invoice.paid) === 0n && !invoice.adjustments.length
                ? [
                    {
                      id: 'cancel-issued',
                      kind: 'command' as const,
                      label: t('invoices:cancelInvoice'),
                      icon: <XCircle aria-hidden="true" />,
                      tone: 'destructive' as const,
                      placement: 'overflow' as const,
                      onSelect: () => setDialog('cancel-issued'),
                    },
                  ]
                : []),
            ]
          : []),
      ]}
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
          <Card className="grid gap-section p-card lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            {/* What is owed comes first: the one figure the user acts on, then its due date. */}
            <div className="min-w-0 space-y-3">
              <p className="text-metadata font-medium text-muted-foreground">
                {issued ? t('invoices:outstanding') : t('invoices:total')}
              </p>
              <p
                className={cn(
                  'text-page-title tabular-nums',
                  invoice.overdue && 'text-warning',
                  issued && settled && 'text-success',
                )}
              >
                {money(issued ? invoice.outstanding : invoice.total)}
              </p>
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
              {issued && (
                <dl className="grid grid-cols-2 gap-form border-t pt-3">
                  <Fact label={t('invoices:total')}>
                    {money(invoice.total)}
                  </Fact>
                  <Fact label={t('invoices:paidAmount')}>
                    {money(invoice.paid)}
                  </Fact>
                </dl>
              )}
              {BigInt(invoice.priorOutstanding) > 0n && (
                <p className="text-metadata text-muted-foreground">
                  {t('invoices:priorOutstanding')}:{' '}
                  <span className="font-medium text-foreground">
                    {money(invoice.priorOutstanding)}
                  </span>
                  . {t('invoices:priorOutstandingHint')}
                </p>
              )}
            </div>

            <dl className="grid min-w-0 content-start gap-form border-t pt-section sm:grid-cols-2 lg:border-l lg:border-t-0 lg:pl-section lg:pt-0">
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
            </dl>
          </Card>

          <section className="space-y-form">
            <h2 className="text-section-title">{t('invoices:lines')}</h2>
            <DataTable
              label={t('invoices:lines')}
              data={lines}
              columns={lineColumns}
              getRowId={(line) => line.id}
            />
          </section>

          {invoice.allocations.length > 0 && (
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
                              to={paymentDetailHref(
                                propertyId,
                                allocation.paymentId,
                              )}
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
                    header: t('invoices:amount'),
                    cell: (allocation) => amount(allocation.amount),
                  },
                ]}
              />
            </section>
          )}
        </div>
      )}
      {invoice && dialog === 'issue' && (
        <IssueDialog
          propertyId={propertyId}
          invoice={invoice}
          close={() => setDialog(undefined)}
        />
      )}
      {invoice && dialog === 'pay' && (
        <RecordPaymentDialog
          propertyId={propertyId}
          invoice={invoice}
          onRecorded={() => setDialog(undefined)}
          close={() => setDialog(undefined)}
        />
      )}
      {invoice && dialog === 'adjust' && (
        <AdjustDialog
          propertyId={propertyId}
          invoice={invoice}
          close={() => setDialog(undefined)}
        />
      )}
      {invoice && dialog === 'cancel-issued' && (
        <CancelIssuedDialog
          propertyId={propertyId}
          invoice={invoice}
          close={() => setDialog(undefined)}
        />
      )}
      {invoice && dialog === 'cancel' && (
        <CancelDraftDialog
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
