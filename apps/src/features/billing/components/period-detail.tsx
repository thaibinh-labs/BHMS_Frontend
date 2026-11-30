import { useQuery } from '@tanstack/react-query';

import { StatusBadge } from '@/components/data-display';
import { PageShell, backToListAction } from '@/components/layouts';
import { QueryState } from '@/components/states';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { periodsApi } from '../api/billing';
import { billingKeys } from '../api/billing-keys';
import {
  monthLabel,
  periodStatusLabel,
  periodStatusTone,
} from '../lib/billing-labels';
import { billingHref } from '../lib/billing-links';
import { useBillingFormat } from '../lib/use-billing-format';

import { ReadingSheet } from './reading-sheet';

/**
 * One billing period. The reading sheet is its working surface; charges and finalization
 * join it as a second tab.
 */
export const PeriodDetail = ({
  propertyId,
  periodId,
}: {
  propertyId: string;
  periodId: string;
}) => {
  const t = useTranslate();
  const format = useBillingFormat();
  const { actor } = useSession();
  const { can } = usePropertyContext();

  const query = useQuery({
    queryKey: billingKeys.sheet(actor, propertyId, periodId),
    queryFn: ({ signal }) => periodsApi.sheet(propertyId, periodId, signal),
    enabled: can('billing.read'),
  });
  const sheet = query.data;
  const period = sheet?.period;
  const title = period
    ? t('billing:periodOf', { month: monthLabel(period.code) })
    : t('billing:periodDetails');

  return (
    <PageShell
      title={title}
      headingPresentation="compact"
      headingAccessory={
        period && (
          <StatusBadge
            label={periodStatusLabel(period.status, t)}
            tone={periodStatusTone(period.status)}
          />
        )
      }
      contentWidth="wide"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('billing:periods'), href: billingHref(propertyId) },
        { label: title },
      ]}
      actions={[backToListAction(billingHref(propertyId), t)]}
    >
      <QueryState
        pending={query.isPending}
        error={query.error}
        retry={() => void query.refetch()}
      />
      {sheet && period && (
        <div className="space-y-section">
          <dl className="flex flex-wrap gap-x-section gap-y-2 text-body">
            <div>
              <dt className="text-metadata text-muted-foreground">
                {t('billing:dates')}
              </dt>
              <dd>
                {format.date(period.startDate)} – {format.date(period.endDate)}
              </dd>
            </div>
            <div>
              <dt className="text-metadata text-muted-foreground">
                {t('billing:readingWindow')}
              </dt>
              <dd>
                {format.date(period.readingWindowStart)} –{' '}
                {format.date(period.readingWindowEnd)}
              </dd>
            </div>
            <div>
              <dt className="text-metadata text-muted-foreground">
                {t('billing:missingReadings')}
              </dt>
              <dd className={sheet.missingCount ? 'text-warning' : undefined}>
                {sheet.missingCount
                  ? t('billing:readingsMissing', { count: sheet.missingCount })
                  : t('billing:noReadingMissing')}
              </dd>
            </div>
          </dl>
          <ReadingSheet
            key={period.version}
            propertyId={propertyId}
            sheet={sheet}
            canWrite={can('billing.manage')}
          />
        </div>
      )}
    </PageShell>
  );
};
