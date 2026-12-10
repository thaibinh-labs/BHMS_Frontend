import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { Link } from 'react-router';

import { StatusBadge } from '@/components/data-display';
import { PageSection } from '@/components/layouts';
import { QueryState } from '@/components/states';
import { Card } from '@/components/ui/card';
import { monthLabel } from '@/lib/business-date';
import { formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { billingKeys } from '../api/billing-keys';
import { chargesApi } from '../api/charges';
import { periodsApi } from '../api/periods';
import { methodLabel, nextDay } from '../lib/billing-labels';
import { periodDetailHref } from '../lib/billing-links';

import { FinalizeContractDialog } from './charge-dialogs';

/**
 * The utility charges of an ended Contract for the month it left, on the Contract page
 * where the user is after the closure. Finalizing them lets the settlement be invoiced at
 * once instead of waiting for the whole period.
 */
export const ContractSettlement = ({
  propertyId,
  contractId,
  actualEndDate,
}: {
  propertyId: string;
  contractId: string;
  actualEndDate: string;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const { actor } = useSession();
  const { can } = usePropertyContext();
  const [finalizing, setFinalizing] = React.useState(false);
  const allowed = can('billing.read');
  // The end date is the first day away, so the month to settle is the one of the day before.
  const [year, number, day] = actualEndDate.split('-').map(Number);
  const month = new Date(Date.UTC(year, number - 1, day - 1))
    .toISOString()
    .slice(0, 7);

  const periods = useQuery({
    queryKey: billingKeys.periods(actor, propertyId, 1),
    queryFn: ({ signal }) => periodsApi.list(propertyId, 1, 12, signal),
    enabled: allowed,
  });
  const period = periods.data?.items.find(
    (item) =>
      item.startDate < actualEndDate && actualEndDate <= nextDay(item.endDate),
  );
  const charges = useQuery({
    queryKey: billingKeys.charges(actor, propertyId, period?.id ?? ''),
    queryFn: ({ signal }) => chargesApi.period(propertyId, period!.id, signal),
    enabled: allowed && Boolean(period),
  });
  if (!allowed) return null;

  const own = charges.data?.contracts.find(
    (contract) => contract.contractId === contractId,
  );

  return (
    <Card className="min-w-0 p-card">
      <PageSection
        title={t('billing:settlementTitle')}
        description={t('billing:settlementOf', { month: monthLabel(month) })}
        actions={
          own &&
          !own.finalized &&
          period?.status === 'open' &&
          can('billing.manage')
            ? [
                {
                  id: 'finalize-contract',
                  kind: 'command',
                  label: t('billing:finalizeSettlement'),
                  priority: 'primary',
                  disabledReason: own.blockers.length
                    ? t('billing:blockerCount', { count: own.blockers.length })
                    : undefined,
                  onSelect: () => setFinalizing(true),
                },
              ]
            : undefined
        }
      >
        <div className="space-y-form border-t pt-form">
          <QueryState
            pending={
              periods.isPending || (Boolean(period) && charges.isPending)
            }
            error={periods.error ?? charges.error}
            retry={() => {
              void periods.refetch();
              void charges.refetch();
            }}
          />
          {periods.data && !period && (
            <p className="text-body text-muted-foreground">
              {t('billing:settlementPeriodNotOpen', {
                month: monthLabel(month),
              })}
            </p>
          )}
          {period && charges.data && !own && (
            <p className="text-body text-muted-foreground">
              {t('billing:settlementNoCharges')}
            </p>
          )}
          {period && own && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-section-title tabular-nums">
                  {formatMoney(own.total, language)}
                </span>
                {own.finalized ? (
                  <StatusBadge label={t('billing:final')} tone="success" />
                ) : own.blockers.length ? (
                  <StatusBadge
                    label={t('billing:blockerCount', {
                      count: own.blockers.length,
                    })}
                    tone="warning"
                  />
                ) : (
                  <StatusBadge label={t('billing:notFinal')} />
                )}
              </div>
              <ul className="space-y-1 text-body">
                {own.charges.map((line) => (
                  <li
                    key={line.serviceId}
                    className="flex flex-wrap justify-between gap-2"
                  >
                    <span>
                      {line.serviceCode} · {methodLabel(line.method, t)}
                    </span>
                    <span className="tabular-nums">
                      {formatMoney(line.amount, language)}
                    </span>
                  </li>
                ))}
              </ul>
              <Link
                className="text-metadata text-primary underline-offset-4 hover:underline"
                to={periodDetailHref(propertyId, period.id)}
              >
                {t('billing:openPeriodCharges', {
                  month: monthLabel(period.code),
                })}
              </Link>
            </>
          )}
        </div>
      </PageSection>
      {finalizing && period && own && (
        <FinalizeContractDialog
          propertyId={propertyId}
          period={period}
          contract={own}
          close={() => setFinalizing(false)}
        />
      )}
    </Card>
  );
};
