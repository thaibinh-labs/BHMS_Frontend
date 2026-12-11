import { DataTable, FilterBar, FilterSelect } from '@/components/data-display';
import type { DataTableColumn } from '@/components/data-display';
import { EmptyState, QueryList } from '@/components/states';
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
import { useOperationalSummary } from '../hooks/use-operational-summary';
import { useReportFilters } from '../hooks/use-report-filters';
import { propertyGroups } from '../lib/property-groups';
import { useRecordLinks } from '../lib/record-links';
import type { OperationalReportId } from '../lib/report-filters';

import { RecordLink } from './record-link';

const statusLabel = {
  available: 'reports:vacant',
  pending_move_in: 'reports:pendingMoveIn',
  occupied: 'reports:occupied',
  inactive: 'reports:inactive',
} as const;

const names = ['status', 'endingSoon'] as const;

type ListRow = { id: string; propertyId: string; propertyCode: string };

/** One operational list, scoped by the dashboard's Property selection and its own filters. */
export const OperationalReport = ({
  report,
}: {
  report: OperationalReportId;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const { filters } = useReportFilters();
  const links = useRecordLinks();
  const url = useUrlFilters(names);
  const criteria = {
    status:
      report === 'rooms' && isRoomStatus(url.applied.status)
        ? url.applied.status
        : '',
    endingSoon: report === 'contracts' && url.applied.endingSoon === 'true',
  };
  const summary = useOperationalSummary(filters.propertyIds);
  const query = useOperationalReport(
    report,
    filters.propertyIds,
    criteria,
    url.page,
  );
  const day = (value: string) => formatDay(value, businessTimeZone);
  const hidden = t('reports:notVisible');
  const filtered = Boolean(criteria.status || criteria.endingSoon);

  const columns = {
    rooms: [
      {
        id: 'room',
        header: t('reports:room'),
        cell: (row) => (
          <RecordLink href={links.room(row.propertyId, row.id)}>
            {row.code}
          </RecordLink>
        ),
      },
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
      {
        id: 'code',
        header: t('reports:contract'),
        cell: (row) => (
          <RecordLink href={links.contract(row.propertyId, row.id)}>
            {row.code}
          </RecordLink>
        ),
      },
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
      {
        id: 'tenant',
        header: t('reports:tenant'),
        cell: (row) =>
          row.tenantName ? (
            <RecordLink href={links.tenant(row.propertyId, row.tenantId)}>
              {row.tenantName}
            </RecordLink>
          ) : (
            hidden
          ),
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
  }[report] as DataTableColumn<ListRow>[];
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
          submittable={false}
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
            <FilterSelect
              label={t('reports:endingSoonFilter')}
              value={criteria.endingSoon ? 'true' : ''}
              anyLabel={t('reports:allRows')}
              options={[{ value: 'true', label: t('reports:endingSoonOnly') }]}
              onChange={(endingSoon) =>
                url.apply({ ...url.applied, endingSoon })
              }
            />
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
        items={(data) => data.items as readonly ListRow[]}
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
            groupBy={
              filters.propertyIds.length === 1
                ? undefined
                : propertyGroups<ListRow>(summary.data?.properties)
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
