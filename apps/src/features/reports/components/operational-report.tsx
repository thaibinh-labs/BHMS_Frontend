import { DataTable, FilterBar, FilterSelect } from '@/components/data-display';
import type { DataTableColumn } from '@/components/data-display';
import { EmptyState, QueryList } from '@/components/states';
import { Checkbox } from '@/components/ui/checkbox';
import { businessTimeZone } from '@/lib/business-date';
import { formatDateTime, formatDay } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { useUrlFilters } from '@/lib/use-url-filters';

import {
  roomStatusValues,
  type OperationalContractRow,
  type OperationalOccupantRow,
  type OperationalRoomRow,
} from '../api/report-contracts';
import {
  isRoomStatus,
  reportPageSize,
  useOperationalReport,
} from '../hooks/use-operational-report';
import { useReportFilters } from '../hooks/use-report-filters';
import type { OperationalReportId } from '../lib/report-filters';

const statusLabel = {
  available: 'reports:vacant',
  pending_move_in: 'reports:pendingMoveIn',
  occupied: 'reports:occupied',
  inactive: 'reports:inactive',
} as const;

const names = ['status', 'endingSoon'] as const;

/** One operational list, scoped by the dashboard's Property selection and its own filters. */
export const OperationalReport = ({
  report,
}: {
  report: OperationalReportId;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const { filters } = useReportFilters();
  const url = useUrlFilters(names);
  const criteria = {
    status:
      report === 'rooms' && isRoomStatus(url.applied.status)
        ? url.applied.status
        : '',
    endingSoon: report === 'contracts' && url.applied.endingSoon === 'true',
  };
  const query = useOperationalReport(
    report,
    filters.propertyIds,
    criteria,
    url.page,
  );
  const day = (value: string) => formatDay(value, businessTimeZone);
  const hidden = t('reports:notVisible');
  const filtered = Boolean(criteria.status || criteria.endingSoon);

  const property = <
    Row extends { propertyCode: string },
  >(): DataTableColumn<Row> => ({
    id: 'property',
    header: t('reports:propertyColumn'),
    cell: (row) => row.propertyCode,
  });
  const columns = {
    rooms: [
      property<OperationalRoomRow>(),
      { id: 'room', header: t('reports:room'), cell: (row) => row.code },
      {
        id: 'building',
        header: t('reports:building'),
        cell: (row) => row.buildingName ?? '—',
      },
      {
        id: 'floor',
        header: t('reports:floor'),
        cell: (row) => row.floorName ?? '—',
      },
      {
        id: 'type',
        header: t('reports:roomType'),
        cell: (row) => row.typeLabel ?? '—',
      },
      {
        id: 'status',
        header: t('reports:status'),
        cell: (row) => t(statusLabel[row.status]),
      },
      {
        id: 'occupants',
        header: t('reports:occupantCount'),
        align: 'end',
        cell: (row) => `${row.currentOccupantCount} / ${row.capacity}`,
      },
    ] satisfies DataTableColumn<OperationalRoomRow>[],
    contracts: [
      property<OperationalContractRow>(),
      { id: 'code', header: t('reports:contract'), cell: (row) => row.code },
      { id: 'room', header: t('reports:room'), cell: (row) => row.roomCode },
      {
        id: 'holder',
        header: t('reports:holder'),
        cell: (row) => row.holderName ?? hidden,
      },
      {
        id: 'start',
        header: t('reports:startDate'),
        cell: (row) => day(row.startDate),
      },
      {
        id: 'end',
        header: t('reports:plannedEnd'),
        cell: (row) =>
          row.plannedEndDate ? day(row.plannedEndDate) : t('reports:noEndDate'),
      },
    ] satisfies DataTableColumn<OperationalContractRow>[],
    occupants: [
      property<OperationalOccupantRow>(),
      {
        id: 'tenant',
        header: t('reports:tenant'),
        cell: (row) => row.tenantName ?? hidden,
      },
      {
        id: 'phone',
        header: t('reports:phone'),
        cell: (row) => row.tenantPhone ?? hidden,
      },
      { id: 'room', header: t('reports:room'), cell: (row) => row.roomCode },
      {
        id: 'contract',
        header: t('reports:contract'),
        cell: (row) => row.contractCode,
      },
      {
        id: 'since',
        header: t('reports:moveInDate'),
        cell: (row) => day(row.startDate),
      },
    ] satisfies DataTableColumn<OperationalOccupantRow>[],
  }[report] as DataTableColumn<{ id: string }>[];
  const label = {
    rooms: t('reports:roomList'),
    contracts: t('reports:contractList'),
    occupants: t('reports:occupantList'),
  }[report];

  return (
    <div className="space-y-4">
      {report !== 'occupants' && (
        <FilterBar
          label={t('reports:searchReport')}
          filtered={filtered}
          onSubmit={() => undefined}
          onClear={url.clear}
        >
          {report === 'rooms' ? (
            <FilterSelect
              label={t('reports:status')}
              value={criteria.status}
              anyLabel={t('reports:allStatuses')}
              options={roomStatusValues.map((value) => ({
                value,
                label: t(statusLabel[value]),
              }))}
              onChange={(status) => url.apply({ ...url.applied, status })}
            />
          ) : (
            <label className="flex items-center gap-2 text-body">
              <Checkbox
                checked={criteria.endingSoon}
                onCheckedChange={(on) =>
                  url.apply({
                    ...url.applied,
                    endingSoon: on === true ? 'true' : '',
                  })
                }
              />
              {t('reports:endingSoonOnly')}
            </label>
          )}
        </FilterBar>
      )}
      {query.data && (
        <p className="text-metadata text-muted-foreground">
          {t('reports:dataAsOf', {
            v0: formatDateTime(query.data.generatedAt, language, {
              dateStyle: 'short',
              timeStyle: 'short',
              timeZone: businessTimeZone,
            }),
          })}
        </p>
      )}
      <QueryList
        query={query}
        items={(data) => data.items as readonly { id: string }[]}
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
            getRowId={(row) => row.id}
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
