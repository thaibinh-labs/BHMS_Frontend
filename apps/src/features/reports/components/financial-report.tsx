import { RefreshCw } from 'lucide-react';

import { DataTable, FilterBar, FilterSelect } from '@/components/data-display';
import type { DataTableColumn } from '@/components/data-display';
import { EmptyState, QueryList } from '@/components/states';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { businessTimeZone } from '@/lib/business-date';
import { formatDay, formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { useUrlFilters } from '@/lib/use-url-filters';

import {
  debtBucketValues,
  paymentMethodValues,
  revenueKindValues,
  type DebtRow,
  type DepositRow,
  type RevenueRow,
} from '../api/financial-contracts';
import { useFinancialSummary } from '../hooks/use-financial';
import {
  useFinancialReport,
  type FinancialCriteria,
} from '../hooks/use-financial-report';
import { reportPageSize } from '../hooks/use-operational-report';
import { useReportFilters } from '../hooks/use-report-filters';
import type { FinancialReportId } from '../lib/report-filters';

type AnyRow = RevenueRow | DebtRow | DepositRow;
const rowId = (row: AnyRow) => ('invoiceId' in row ? row.invoiceId : row.id);

const names = ['kind', 'method', 'bucket', 'overdueOnly', 'roomId'] as const;

const kindLabel = {
  collected: 'reports:kindCollected',
  refunded: 'reports:kindRefunded',
  invoiced: 'reports:kindInvoiced',
  unallocated: 'reports:kindUnallocated',
} as const;
const methodLabel = {
  cash: 'reports:methodCash',
  bank_transfer: 'reports:methodBank',
} as const;
const bucketLabel = {
  days_1_7: 'reports:overdue1To7',
  days_8_30: 'reports:overdue8To30',
  over_30: 'reports:overdueOver30',
} as const;

/** One money list behind a dashboard figure, with its out-of-date notice and refresh. */
export const FinancialReport = ({ report }: { report: FinancialReportId }) => {
  const t = useTranslate();
  const language = useLanguage();
  const { filters } = useReportFilters();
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
  const day = (value: string) => formatDay(value, businessTimeZone);
  const money = (value: string) => formatMoney(value, language);
  const hidden = t('reports:notVisible');
  const filtered = Boolean(
    criteria.kind ||
      criteria.method ||
      criteria.bucket ||
      criteria.overdueOnly ||
      criteria.roomId,
  );

  const columns = {
    revenue: [
      {
        id: 'date',
        header: t('reports:dateColumn'),
        cell: (row: RevenueRow) => day(row.date),
      },
      {
        id: 'kind',
        header: t('reports:kind'),
        cell: (row: RevenueRow) => t(kindLabel[row.kind]),
      },
      {
        id: 'code',
        header: t('reports:codeColumn'),
        cell: (row: RevenueRow) => row.code,
      },
      {
        id: 'property',
        header: t('reports:propertyColumn'),
        cell: (row: RevenueRow) => row.propertyCode,
      },
      {
        id: 'room',
        header: t('reports:room'),
        cell: (row: RevenueRow) => row.roomCode ?? '—',
      },
      {
        id: 'method',
        header: t('reports:methodColumn'),
        cell: (row: RevenueRow) =>
          row.method ? t(methodLabel[row.method]) : '—',
      },
      {
        id: 'reference',
        header: t('reports:referenceColumn'),
        cell: (row: RevenueRow) => row.reference ?? '—',
      },
      {
        id: 'counterparty',
        header: t('reports:counterpartyColumn'),
        cell: (row: RevenueRow) => row.counterparty ?? hidden,
      },
      {
        id: 'amount',
        header: t('reports:amountColumn'),
        align: 'end' as const,
        cell: (row: RevenueRow) => money(row.amount),
      },
    ] satisfies DataTableColumn<RevenueRow>[],
    debt: [
      {
        id: 'invoice',
        header: t('reports:invoiceColumn'),
        cell: (row: DebtRow) => row.code,
      },
      {
        id: 'property',
        header: t('reports:propertyColumn'),
        cell: (row: DebtRow) => row.propertyCode,
      },
      {
        id: 'room',
        header: t('reports:room'),
        cell: (row: DebtRow) => row.roomCode,
      },
      {
        id: 'recipient',
        header: t('reports:recipientColumn'),
        cell: (row: DebtRow) => row.recipientName ?? hidden,
      },
      {
        id: 'month',
        header: t('reports:monthColumn2'),
        cell: (row: DebtRow) => row.month,
      },
      {
        id: 'due',
        header: t('reports:dueDateColumn'),
        cell: (row: DebtRow) => day(row.dueDate),
      },
      {
        id: 'overdue',
        header: t('reports:overdueDaysColumn'),
        cell: (row: DebtRow) =>
          row.overdue
            ? t('reports:overdueDaysValue', { v0: row.overdueDays })
            : t('reports:onTime'),
      },
      {
        id: 'total',
        header: t('reports:totalColumn'),
        align: 'end' as const,
        cell: (row: DebtRow) => money(row.total),
      },
      {
        id: 'paid',
        header: t('reports:paidColumn'),
        align: 'end' as const,
        cell: (row: DebtRow) => money(row.paid),
      },
      {
        id: 'outstanding',
        header: t('reports:outstandingColumn'),
        align: 'end' as const,
        cell: (row: DebtRow) => money(row.outstanding),
      },
    ] satisfies DataTableColumn<DebtRow>[],
    deposits: [
      {
        id: 'contract',
        header: t('reports:contract'),
        cell: (row: DepositRow) => row.contractCode,
      },
      {
        id: 'property',
        header: t('reports:propertyColumn'),
        cell: (row: DepositRow) => row.propertyCode,
      },
      {
        id: 'room',
        header: t('reports:room'),
        cell: (row: DepositRow) => row.roomCode,
      },
      {
        id: 'collected',
        header: t('reports:collectedOnColumn'),
        cell: (row: DepositRow) => day(row.collectedOn),
      },
      {
        id: 'method',
        header: t('reports:methodColumn'),
        cell: (row: DepositRow) => t(methodLabel[row.method]),
      },
      {
        id: 'amount',
        header: t('reports:amountColumn'),
        align: 'end' as const,
        cell: (row: DepositRow) => money(row.amount),
      },
    ] satisfies DataTableColumn<DepositRow>[],
  }[report] as DataTableColumn<AnyRow>[];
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
        <FilterBar
          label={t('reports:searchReport')}
          filtered={filtered}
          onSubmit={() => undefined}
          onClear={url.clear}
        >
          {report === 'revenue'
            ? [
                <FilterSelect
                  key="kind"
                  label={t('reports:kind')}
                  value={criteria.kind}
                  anyLabel={t('reports:allKinds')}
                  options={revenueKindValues.map((value) => ({
                    value,
                    label: t(kindLabel[value]),
                  }))}
                  onChange={(kind) => set({ kind })}
                />,
                <FilterSelect
                  key="method"
                  label={t('reports:methodColumn')}
                  value={criteria.method}
                  anyLabel={t('reports:allMethods')}
                  options={paymentMethodValues.map((value) => ({
                    value,
                    label: t(methodLabel[value]),
                  }))}
                  onChange={(method) => set({ method })}
                />,
              ]
            : [
                <FilterSelect
                  key="bucket"
                  label={t('reports:overdueDaysColumn')}
                  value={criteria.bucket}
                  anyLabel={t('reports:allBuckets')}
                  options={debtBucketValues.map((value) => ({
                    value,
                    label: t(bucketLabel[value]),
                  }))}
                  onChange={(bucket) => set({ bucket })}
                />,
                <label
                  key="overdue"
                  className="flex items-center gap-2 text-body"
                >
                  <Checkbox
                    checked={criteria.overdueOnly}
                    onCheckedChange={(on) =>
                      set({ overdueOnly: on === true ? 'true' : '' })
                    }
                  />
                  {t('reports:overdueOnly')}
                </label>,
              ]}
        </FilterBar>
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
