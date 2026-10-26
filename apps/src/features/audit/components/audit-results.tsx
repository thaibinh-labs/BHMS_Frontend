import {
  DataTable,
  StatusBadge,
  TableDetailLink,
} from '@/components/data-display';

import type { AuditFilterOptions, AuditSummary } from '../api/audit-contracts';
import { auditDate } from '../lib/audit-filters';
import {
  auditActorLabel,
  auditLabel,
  auditOutcome,
  auditPropertyLabel,
  auditResourceLabel,
} from '../lib/audit-presentation';

export const AuditResults = ({
  events,
  metadata,
  detailHref,
}: {
  events: AuditSummary[];
  metadata?: AuditFilterOptions;
  detailHref: (id: string) => string;
}) => (
  <DataTable
    data={events}
    getRowId={(event) => event.id}
    label="Lịch sử thao tác"
    onRowClick={(row, event) => {
      const link = Array.from(
        event.currentTarget.querySelectorAll<HTMLAnchorElement>('a[href]'),
      ).find((anchor) => anchor.getAttribute('href') === detailHref(row.id));
      link?.focus({ preventScroll: true });
      link?.click();
    }}
    columns={[
      {
        id: 'time',
        header: 'Thời điểm (UTC+07:00)',
        className: 'min-w-44',
        cell: (event) => (
          <time dateTime={event.occurredAtUtc}>
            {auditDate(event.occurredAtUtc)}
          </time>
        ),
      },
      {
        id: 'actor',
        header: 'Tác nhân (tên hiện tại)',
        className: 'min-w-48 max-w-64 [overflow-wrap:anywhere]',
        cell: (event) => auditActorLabel(event),
      },
      {
        id: 'action',
        header: 'Hành động',
        className: 'min-w-48 max-w-64 [overflow-wrap:anywhere]',
        cell: (event) => auditLabel(metadata, 'actions', event.action),
      },
      {
        id: 'resource',
        header: 'Tài nguyên',
        className: 'min-w-52 max-w-72 [overflow-wrap:anywhere]',
        cell: (event) => (
          <div className="space-y-1">
            <p className="font-medium">{auditResourceLabel(event)}</p>
            <p className="text-xs text-muted-foreground">
              {auditLabel(metadata, 'resourceTypes', event.resource.type)}
            </p>
          </div>
        ),
      },
      {
        id: 'scope',
        header: 'Phạm vi',
        className: 'min-w-44 max-w-60 [overflow-wrap:anywhere]',
        cell: (event) => auditPropertyLabel(event),
      },
      {
        id: 'outcome',
        header: 'Kết quả',
        className: 'min-w-32 max-w-60 [overflow-wrap:anywhere]',
        cell: (event) => (
          <div className="space-y-1">
            <StatusBadge {...auditOutcome(event.outcome)} />
            {event.reasonCode && (
              <p className="text-xs text-muted-foreground">
                <span className="sr-only">Mã lý do: </span>
                {event.reasonCode}
              </p>
            )}
          </div>
        ),
      },
    ]}
    rowActions={(event) => (
      <TableDetailLink
        to={detailHref(event.id)}
        label={`Xem chi tiết sự kiện ${event.id}`}
      />
    )}
  />
);
