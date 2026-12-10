import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { isApiError } from '@/lib/api-error';
import { useSession } from '@/lib/session/session-provider';

import { reportRefreshPolicy } from '../api/reports-keys';
import { useOperationalSummary } from '../hooks/use-operational-summary';
import { useReportFilters } from '../hooks/use-report-filters';

import { DashboardFilters, type PropertyOption } from './dashboard-filters';
import { ContractsTile, OccupancyTile } from './operational-tiles';
import { Reveal } from './reveal';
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
  const { filters, set } = useReportFilters();
  const queryClient = useQueryClient();
  const { actor } = useSession();
  const summary = useOperationalSummary(filters.propertyIds);
  const operational = !(
    isApiError(summary.error) && summary.error.kind === 'forbidden'
  );

  // Figures count up and charts draw once per visit; a refetch only swaps the numbers.
  const entered = useRef(false);
  const animate = !entered.current;
  useEffect(() => {
    if (summary.data) entered.current = true;
  }, [summary.data]);

  const failed = summary.isError && !summary.data;

  return (
    <div className="grid grid-cols-12 gap-section">
      <Reveal step={0} className="order-1 col-span-12">
        <DashboardFilters
          filters={filters}
          onChange={set}
          properties={properties}
          generatedAt={summary.data?.generatedAt}
          fetching={summary.isFetching}
          showCompare={false}
          onRefresh={() =>
            void queryClient.invalidateQueries({
              predicate: reportRefreshPolicy(actor),
            })
          }
        />
      </Reveal>
      {operational && (
        <>
          <Reveal
            step={1}
            className="order-2 col-span-12 grid grid-cols-2 gap-section md:grid-cols-3 xl:grid-cols-5"
          >
            <OccupancyTile
              figures={summary.data?.totals}
              animate={animate}
              failed={failed}
            />
            <ContractsTile
              figures={summary.data?.totals}
              animate={animate}
              failed={failed}
            />
          </Reveal>
          <Reveal
            step={2}
            className="order-3 col-span-12 md:order-6 xl:col-span-6"
          >
            <TodoRegion query={summary} filters={filters} />
          </Reveal>
          <Reveal
            step={3}
            className="order-4 col-span-12 md:col-span-6 xl:col-span-4"
          >
            <RoomStatusRegion query={summary} animate={animate} />
          </Reveal>
        </>
      )}
    </div>
  );
};
