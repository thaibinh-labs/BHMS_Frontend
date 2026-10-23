import {
  DataTable,
  StatusBadge,
  TableDetailLink,
  TablePrimaryLink,
} from '@/components/data-display';

import type { AuditFilterOptions, AuditSummary } from '../api/audit-contracts';
import { auditDate } from '../lib/audit-filters';
import {
  auditActorLabel,
  auditLabel,
  auditOutcome,
} from '../lib/audit-presentation';

export const AuditResults = ({
  events,
  metadata,
  names,
  detailHref,
  property,
}: {
  events: AuditSummary[];
  metadata?: AuditFilterOptions;
  names: Record<string, string>;
  detailHref: (id: string) => string;
  property: { id: string; code: string; name: string } | null;
}) => (
  <DataTable
    data={events}
    getRowId={(event) => event.id}
    label="Lịch sử thao tác"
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
        header: 'Tác nhân',
        className: 'min-w-48 max-w-64 [overflow-wrap:anywhere]',
        cell: (event) => auditActorLabel(event, names),
      },
      {
        id: 'action',
        header: 'Hành động',
        className: 'min-w-48 max-w-64 [overflow-wrap:anywhere]',
        cell: (event) => (
          <TablePrimaryLink href={detailHref(event.id)}>
            <span>
              {auditLabel(metadata, 'actions', event.action)}
              <span className="sr-only"> · Xem sự kiện {event.id}</span>
            </span>
          </TablePrimaryLink>
        ),
      },
      {
        id: 'resource',
        header: 'Tài nguyên',
        className: 'min-w-52 max-w-72 [overflow-wrap:anywhere]',
        cell: (event) => (
          <div className="space-y-1">
            <p className="font-medium">
              {event.resourceReference || event.resourceId || 'Không ghi nhận'}
            </p>
            <p className="text-xs text-muted-foreground">
              {auditLabel(metadata, 'resourceTypes', event.resourceType)}
            </p>
          </div>
        ),
      },
      {
        id: 'scope',
        header: 'Phạm vi',
        className: 'min-w-44 max-w-60 [overflow-wrap:anywhere]',
        cell: (event) =>
          !event.propertyId
            ? 'Toàn hệ thống'
            : property?.id === event.propertyId
              ? `${property.code} · ${property.name}`
              : `ID khu trọ: ${event.propertyId}`,
      },
      {
        id: 'outcome',
        header: 'Kết quả',
        className: 'whitespace-nowrap',
        cell: (event) => <StatusBadge {...auditOutcome(event.outcome)} />,
      },
      {
        id: 'reason',
        header: 'Mã lý do',
        className: 'min-w-40 max-w-60 [overflow-wrap:anywhere]',
        cell: (event) => event.reasonCode ?? 'Không ghi nhận',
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
