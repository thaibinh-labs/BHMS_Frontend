import { useQuery } from '@tanstack/react-query';
import { Ban, Split, Undo2, Wallet } from 'lucide-react';
import * as React from 'react';
import { Link, useNavigate } from 'react-router';

import {
  DataTable,
  Fact,
  StatusBadge,
  TableActionButton,
} from '@/components/data-display';
import { PageShell, backToListAction } from '@/components/layouts';
import { ForbiddenState, QueryState } from '@/components/states';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { appHref } from '@/config/paths';
import { formatDay, formatInstant, formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';
import { cn } from '@/utils/cn';

import { invoiceKeys } from '../api/invoice-keys';
import { paymentsApi } from '../api/payments';
import {
  paymentMethodLabel,
  paymentStatusLabel,
  paymentStatusTone,
} from '../lib/invoice-labels';
import {
  invoiceDetailHref,
  paymentDetailHref,
  paymentsHref,
} from '../lib/invoice-links';

import { AllocateDialog } from './allocate-dialog';
import {
  RefundDialog,
  ReverseAllocationDialog,
  VoidPaymentDialog,
} from './correction-dialogs';

type Dialog =
  | { kind: 'allocate' | 'void' | 'refund' }
  | {
      kind: 'reverse';
      allocation: { id: string; invoiceCode: string | null; amount: string };
    };

const linkClass = 'text-primary underline-offset-4 hover:underline';

/**
 * One payment: the money received, where it went, what was refunded and, once voided,
 * why and what replaced it. A recorded payment never changes; allocations only add up.
 */
export const PaymentDetail = ({
  propertyId,
  paymentId,
}: {
  propertyId: string;
  paymentId: string;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const { actor } = useSession();
  const { can } = usePropertyContext();
  const allowed = can('payment.record');
  const navigate = useNavigate();
  const [dialog, setDialog] = React.useState<Dialog>();
  const close = () => setDialog(undefined);

  const query = useQuery({
    queryKey: invoiceKeys.payment(actor, propertyId, paymentId),
    queryFn: ({ signal }) => paymentsApi.detail(propertyId, paymentId, signal),
    enabled: allowed,
  });
  const payment = query.data;
  const money = (amount: string) => formatMoney(amount, language);
  const amount = (value: string) => (
    <span className="block text-right tabular-nums">{money(value)}</span>
  );
  const open = payment !== undefined && payment.status !== 'voided';
  const holds = open && BigInt(payment.unallocated) > 0n;
  const canCorrect = can('payment.correct') && open;

  const title = payment?.code ?? t('invoices:paymentDetails');
  const paymentLink = (id: string) => (
    <Link className={linkClass} to={paymentDetailHref(propertyId, id)}>
      {t('invoices:openPayment')}
    </Link>
  );

  return (
    <PageShell
      title={title}
      headingPresentation="compact"
      headingAccessory={
        payment && (
          <StatusBadge
            label={paymentStatusLabel(payment.status, t)}
            tone={paymentStatusTone(payment.status)}
          />
        )
      }
      contentWidth="wide"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('invoices:payments'), href: paymentsHref(propertyId) },
        { label: title },
      ]}
      actions={[
        backToListAction(paymentsHref(propertyId), t),
        ...(allowed && holds
          ? [
              {
                id: 'allocate',
                kind: 'command' as const,
                label: t('invoices:allocate'),
                shortLabel: t('invoices:allocate'),
                icon: <Split aria-hidden="true" />,
                priority: 'primary' as const,
                onSelect: () => setDialog({ kind: 'allocate' }),
              },
            ]
          : []),
        ...(canCorrect && holds
          ? [
              {
                id: 'refund',
                kind: 'command' as const,
                label: t('invoices:refund'),
                icon: <Wallet aria-hidden="true" />,
                placement: 'overflow' as const,
                onSelect: () => setDialog({ kind: 'refund' }),
              },
            ]
          : []),
        // A refunded payment cannot be voided.
        ...(canCorrect && BigInt(payment.refunded) === 0n
          ? [
              {
                id: 'void',
                kind: 'command' as const,
                label: t('invoices:voidPaymentAction'),
                icon: <Ban aria-hidden="true" />,
                tone: 'destructive' as const,
                placement: 'overflow' as const,
                onSelect: () => setDialog({ kind: 'void' }),
              },
            ]
          : []),
      ]}
    >
      {!allowed ? (
        <ForbiddenState />
      ) : (
        <QueryState
          pending={query.isPending}
          error={query.error}
          retry={() => void query.refetch()}
        />
      )}
      {payment && (
        <div className="space-y-section">
          {payment.status === 'voided' && (
            <Alert variant="warning">
              <AlertTitle>{t('invoices:voided')}</AlertTitle>
              <AlertDescription>
                {payment.voidReason}
                {payment.voidedAt && ` · ${formatInstant(payment.voidedAt)}`}
              </AlertDescription>
            </Alert>
          )}
          <Card className="grid gap-section p-card lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            {/* What can still be acted on comes first: the money not yet allocated. */}
            <div className="min-w-0 space-y-3">
              <p className="text-metadata font-medium text-muted-foreground">
                {holds ? t('invoices:unallocated') : t('invoices:amount')}
              </p>
              <p
                className={cn(
                  'text-page-title tabular-nums',
                  payment.status === 'voided' &&
                    'text-muted-foreground line-through',
                )}
              >
                {money(holds ? payment.unallocated : payment.amount)}
              </p>
              <dl className="grid grid-cols-2 gap-form border-t pt-3 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
                {holds && (
                  <Fact label={t('invoices:amount')}>
                    {money(payment.amount)}
                  </Fact>
                )}
                <Fact label={t('invoices:allocated')}>
                  {money(payment.allocated)}
                </Fact>
                <Fact label={t('invoices:refundedAmount')}>
                  {money(payment.refunded)}
                </Fact>
              </dl>
            </div>

            <dl className="grid min-w-0 content-start gap-form border-t pt-section sm:grid-cols-2 lg:border-l lg:border-t-0 lg:pl-section lg:pt-0">
              <Fact label={t('invoices:paymentDate')}>
                {formatDay(payment.paymentDate)}
              </Fact>
              <Fact label={t('invoices:method')}>
                {paymentMethodLabel(payment.method, t)}
                {payment.reference && (
                  <span className="block text-metadata font-normal text-muted-foreground">
                    {payment.reference}
                  </span>
                )}
              </Fact>
              <Fact label={t('invoices:contract')}>
                {payment.contractId ? (
                  <Link
                    className={linkClass}
                    to={appHref(
                      'contract',
                      { contractId: payment.contractId },
                      { propertyId },
                    )}
                  >
                    {payment.contractCode}
                  </Link>
                ) : (
                  '—'
                )}
              </Fact>
              <Fact label={t('invoices:recordedAt')}>
                {formatInstant(payment.created)}
              </Fact>
              {payment.replacesPaymentId && (
                <Fact label={t('invoices:replacesPayment')}>
                  {paymentLink(payment.replacesPaymentId)}
                </Fact>
              )}
              {payment.replacedByPaymentId && (
                <Fact label={t('invoices:replacedByPayment')}>
                  {paymentLink(payment.replacedByPaymentId)}
                </Fact>
              )}
              {payment.note && (
                <Fact label={t('invoices:note')} wide>
                  {payment.note}
                </Fact>
              )}
            </dl>
          </Card>

          <section className="space-y-form">
            <h2 className="text-section-title">{t('invoices:allocations')}</h2>
            {payment.allocations.length ? (
              <DataTable
                label={t('invoices:allocations')}
                data={payment.allocations}
                getRowId={(allocation) => allocation.id}
                rowActions={(allocation) =>
                  canCorrect &&
                  !allocation.reversed &&
                  !allocation.reversesAllocationId ? (
                    <TableActionButton
                      icon={Undo2}
                      tone="destructive"
                      label={t('invoices:reverseAllocationOf', {
                        code: allocation.invoiceCode ?? t('invoices:invoice'),
                      })}
                      tooltip={t('invoices:reverseAllocation')}
                      onClick={() => setDialog({ kind: 'reverse', allocation })}
                    />
                  ) : null
                }
                columns={[
                  {
                    id: 'when',
                    header: t('invoices:recordedAt'),
                    cell: (allocation) => formatInstant(allocation.createdAt),
                  },
                  {
                    id: 'invoice',
                    header: t('invoices:invoice'),
                    cell: (allocation) => (
                      <div>
                        <Link
                          className={
                            allocation.reversed
                              ? `${linkClass} line-through`
                              : linkClass
                          }
                          to={invoiceDetailHref(
                            propertyId,
                            allocation.invoiceId,
                          )}
                        >
                          {allocation.invoiceCode ?? t('invoices:invoice')}
                        </Link>
                        {allocation.reason && (
                          <p className="text-metadata text-muted-foreground">
                            {allocation.reason}
                          </p>
                        )}
                      </div>
                    ),
                  },
                  {
                    id: 'room',
                    header: t('invoices:room'),
                    cell: (allocation) => allocation.roomCode,
                  },
                  {
                    id: 'amount',
                    header: t('invoices:amount'),
                    cell: (allocation) => amount(allocation.amount),
                  },
                ]}
              />
            ) : (
              <p className="text-body text-muted-foreground">
                {t('invoices:noAllocationsYet')}
              </p>
            )}
          </section>

          {payment.refunds.length > 0 && (
            <section className="space-y-form">
              <h2 className="text-section-title">{t('invoices:refunds')}</h2>
              <DataTable
                label={t('invoices:refunds')}
                data={payment.refunds}
                getRowId={(refund) => refund.id}
                columns={[
                  {
                    id: 'date',
                    header: t('invoices:refundDate'),
                    cell: (refund) => formatDay(refund.refundDate),
                  },
                  {
                    id: 'method',
                    header: t('invoices:method'),
                    cell: (refund) => (
                      <div>
                        {paymentMethodLabel(refund.method, t)}
                        {refund.reference && (
                          <p className="text-metadata text-muted-foreground">
                            {refund.reference}
                          </p>
                        )}
                      </div>
                    ),
                  },
                  {
                    id: 'reason',
                    header: t('invoices:reason'),
                    cell: (refund) => refund.reason,
                  },
                  {
                    id: 'amount',
                    header: t('invoices:amount'),
                    cell: (refund) => amount(refund.amount),
                  },
                ]}
              />
            </section>
          )}
        </div>
      )}
      {payment && dialog?.kind === 'allocate' && (
        <AllocateDialog
          propertyId={propertyId}
          payment={payment}
          close={close}
        />
      )}
      {payment && dialog?.kind === 'refund' && (
        <RefundDialog propertyId={propertyId} payment={payment} close={close} />
      )}
      {payment && dialog?.kind === 'void' && (
        <VoidPaymentDialog
          propertyId={propertyId}
          payment={payment}
          onReplaced={(id) => {
            close();
            navigate(paymentDetailHref(propertyId, id));
          }}
          close={close}
        />
      )}
      {payment && dialog?.kind === 'reverse' && (
        <ReverseAllocationDialog
          propertyId={propertyId}
          payment={payment}
          allocation={dialog.allocation}
          close={close}
        />
      )}
    </PageShell>
  );
};
