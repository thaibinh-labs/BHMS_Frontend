import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { isApiError } from '@/lib/api-error';
import { useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

import { reportRefreshPolicy } from '../api/reports-keys';
import {
  useDebtBreakdown,
  useFinancialSummary,
  useRevenueSeries,
} from '../hooks/use-financial';
import { useOperationalSummary } from '../hooks/use-operational-summary';
import { useReportFilters } from '../hooks/use-report-filters';

import { DashboardFilters, type PropertyOption } from './dashboard-filters';
import { DebtRegion } from './debt-region';
import {
  CollectedTile,
  DepositsTile,
  OutstandingTile,
} from './financial-tiles';
import { ContractsTile, OccupancyTile } from './operational-tiles';
import { Reveal } from './reveal';
import { RevenueRegion } from './revenue-region';
import { RoomStatusRegion } from './room-status-region';
import { TodoRegion } from './todo-region';

/**
 * The dashboard. A Cashier has no operational reach: that query answers 403 and its regions are
 * left out, not shown as errors.
 */
export const Dashboard = ({
  properties,
}: {
  properties: readonly PropertyOption[];
}) => {
  const t = useTranslate();
  const { filters, set, propertyFixed } = useReportFilters();
  const queryClient = useQueryClient();
  const { actor } = useSession();
  const summary = useOperationalSummary(filters.propertyIds);
  const money = useFinancialSummary(filters);
  const series = useRevenueSeries(filters.propertyIds);
  const debt = useDebtBreakdown(filters.propertyIds);
  const forbidden = (error: unknown) =>
    isApiError(error) && error.kind === 'forbidden';
  const operational = !forbidden(summary.error);
  const financial = !forbidden(money.error);

  // Figures count up and charts draw once per visit; a refetch only swaps the numbers.
  const entered = useRef(false);
  const animate = !entered.current;
  const ready = Boolean(summary.data || money.data);
  useEffect(() => {
    if (ready) entered.current = true;
  }, [ready]);

  const failed = summary.isError && !summary.data;

  return (
    <div className="grid grid-cols-12 gap-section">
      <Reveal step={0} className="order-1 col-span-12">
        <DashboardFilters
          filters={filters}
          onChange={set}
          properties={propertyFixed ? [] : properties}
          generatedAt={(money.data ?? summary.data)?.generatedAt}
          fetching={summary.isFetching || money.isFetching}
          showCompare={financial}
          onRefresh={() =>
            void queryClient.invalidateQueries({
              predicate: reportRefreshPolicy(actor),
            })
          }
        />
        {filters.period === 'custom' && !money.data && !money.isError && (
          <p role="status" className="pt-2 text-metadata text-muted-foreground">
            {t('reports:periodRequired')}
          </p>
        )}
      </Reveal>
      <Reveal
        step={1}
        className="order-2 col-span-12 grid grid-cols-2 gap-section empty:hidden md:grid-cols-3 xl:grid-cols-5"
      >
        {operational && (
          <OccupancyTile
            figures={summary.data?.totals}
            animate={animate}
            failed={failed}
          />
        )}
        {financial && <CollectedTile query={money} animate={animate} />}
        {financial && <OutstandingTile query={money} animate={animate} />}
        {operational && (
          <ContractsTile
            figures={summary.data?.totals}
            animate={animate}
            failed={failed}
          />
        )}
        {financial && <DepositsTile query={money} animate={animate} />}
      </Reveal>
      <Reveal step={2} className="order-3 col-span-12 md:order-6 xl:col-span-6">
        <TodoRegion
          operational={operational ? summary : undefined}
          summary={financial ? money : undefined}
          debt={financial ? debt : undefined}
          filters={filters}
        />
      </Reveal>
      {financial && (
        <Reveal
          step={3}
          className="order-4 col-span-12 md:order-4 xl:col-span-8"
        >
          <RevenueRegion query={series} animate={animate} />
        </Reveal>
      )}
      {operational && (
        <Reveal
          step={4}
          className="order-5 col-span-12 md:col-span-6 xl:col-span-4"
        >
          <RoomStatusRegion query={summary} animate={animate} />
        </Reveal>
      )}
      {financial && (
        <Reveal
          step={5}
          className="order-5 col-span-12 md:col-span-6 xl:col-span-6"
        >
          <DebtRegion query={debt} animate={animate} />
        </Reveal>
      )}
    </div>
  );
};
