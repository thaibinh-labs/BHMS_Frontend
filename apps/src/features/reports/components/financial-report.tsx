import { RefreshCw, X } from 'lucide-react';

import { DataTable } from '@/components/data-display';
import { EmptyState, QueryList } from '@/components/states';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useTranslate } from '@/lib/i18n/instance';
import { useUrlFilters } from '@/lib/use-url-filters';

import { useFinancialSummary } from '../hooks/use-financial';
import {
  useFinancialReport,
  type FinancialCriteria,
} from '../hooks/use-financial-report';
import { reportPageSize } from '../hooks/use-operational-report';
import { useReportFilters } from '../hooks/use-report-filters';
import { propertyGroups } from '../lib/property-groups';
import type { FinancialReportId } from '../lib/report-filters';

import {
  useFinancialColumns,
  type AnyFinancialRow as AnyRow,
} from './financial-columns';
import { FinancialFilters } from './financial-filters';

const rowId = (row: AnyRow) => ('invoiceId' in row ? row.invoiceId : row.id);

const names = ['kind', 'method', 'bucket', 'overdueOnly', 'roomId'] as const;

/** The room a debt list is narrowed to, read from its rows because the URL carries only the id. */
const roomCodeOf = (items: readonly AnyRow[] | undefined) => {
  const first = items?.[0];

  return first && 'roomCode' in first ? first.roomCode : undefined;
};

const RoomFilterChip = ({
  code,
  onClear,
}: {
  code?: string | null;
  onClear: () => void;
}) => {
  const t = useTranslate();

  return (
    <div>
      <Button
        variant="secondary"
        icon={<X aria-hidden="true" className="size-4" />}
        aria-label={t('reports:clearRoomFilter')}
        onClick={onClear}
      >
        {t('reports:roomFilter', { v0: code ?? '…' })}
      </Button>
    </div>
  );
};

/** One money list behind a dashboard figure, with its out-of-date notice and refresh. */
export const FinancialReport = ({ report }: { report: FinancialReportId }) => {
  const t = useTranslate();
  const { filters } = useReportFilters();
  const columns = useFinancialColumns(report);
  const url = useUrlFilters(names);
  const criteria: FinancialCriteria = {
    kind: report === 'revenue' ? url.applied.kind : '',
    method: report === 'revenue' ? url.applied.method : '',
    bucket: report === 'debt' ? url.applied.bucket : '',
    overdueOnly: report === 'debt' && url.applied.overdueOnly === 'true',
    roomId: report === 'revenue' ? '' : url.applied.roomId,
  };
  // The summary being explained: its time lets the server say whether these rows changed since.
  const summary = useFinancialSummary(filters);
  const query = useFinancialReport(
    report,
    filters,
    criteria,
    url.page,
    summary.data?.generatedAt,
  );
  const filtered = Boolean(
    criteria.kind ||
      criteria.method ||
      criteria.bucket ||
      criteria.overdueOnly ||
      criteria.roomId,
  );

  const label = {
    revenue: t('reports:revenueList'),
    debt: t('reports:debtList'),
    deposits: t('reports:depositList'),
  }[report];
  const set = (patch: Partial<Record<(typeof names)[number], string>>) =>
    url.apply({ ...url.applied, ...patch });

  return (
    <div className="space-y-4">
      {report !== 'deposits' && (
        <FinancialFilters
          report={report}
          criteria={criteria}
          filtered={filtered}
          onChange={set}
          onClear={url.clear}
        />
      )}
      {criteria.roomId && (
        <RoomFilterChip
          code={roomCodeOf(query.data?.items)}
          onClear={() => set({ roomId: '' })}
        />
      )}
      {query.data?.outOfDate && (
        <Alert>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            {t('reports:outOfDate')}
            <Button
              variant="secondary"
              icon={<RefreshCw aria-hidden="true" className="size-4" />}
              onClick={() => {
                void summary.refetch().then(() => query.refetch());
              }}
            >
              {t('reports:refreshData')}
            </Button>
          </AlertDescription>
        </Alert>
      )}
      <QueryList
        query={query}
        items={(data) => data.items as readonly AnyRow[]}
        empty={
          <EmptyState
            title={t('reports:noMatchingRows')}
            description={t('reports:tryOtherFilters')}
          />
        }
      >
        {(items, data) => (
          <DataTable
            label={label}
            data={items}
            columns={columns}
            getRowId={rowId}
            groupBy={
              filters.propertyIds.length === 1
                ? undefined
                : propertyGroups<AnyRow>(summary.data?.properties)
            }
            pagination={{
              page: data.page,
              pageSize: reportPageSize,
              totalRecords: data.totalCount,
            }}
            onPageChange={url.setPage}
          />
        )}
      </QueryList>
    </div>
  );
};
