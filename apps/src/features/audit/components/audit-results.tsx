import {
  DataTable,
  StatusBadge,
  TableDetailLink,
} from '@/components/data-display';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';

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
}) => {
  const t = useTranslate();
  const language = useLanguage();

  return (
    <DataTable
      data={events}
      getRowId={(event) => event.id}
      label={t('common:activityHistory')}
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
          header: t('audit:timeUTC0700'),
          className: 'min-w-44',
          cell: (event) => (
            <time dateTime={event.occurredAtUtc}>
              {auditDate(event.occurredAtUtc, language)}
            </time>
          ),
        },
        {
          id: 'actor',
          header: t('audit:actorCurrentName'),
          className: 'min-w-48 max-w-64 [overflow-wrap:anywhere]',
          cell: (event) => auditActorLabel(event, t),
        },
        {
          id: 'action',
          header: t('audit:action'),
          className: 'min-w-48 max-w-64 [overflow-wrap:anywhere]',
          cell: (event) => auditLabel(metadata, 'actions', event.action, t),
        },
        {
          id: 'resource',
          header: t('audit:resource'),
          className: 'min-w-52 max-w-72 [overflow-wrap:anywhere]',
          cell: (event) => (
            <div className="space-y-1">
              <p className="font-medium">{auditResourceLabel(event, t)}</p>
              <p className="text-xs text-muted-foreground">
                {auditLabel(metadata, 'resourceTypes', event.resource.type, t)}
              </p>
            </div>
          ),
        },
        {
          id: 'scope',
          header: t('audit:scope'),
          className: 'min-w-44 max-w-60 [overflow-wrap:anywhere]',
          cell: (event) => auditPropertyLabel(event, t),
        },
        {
          id: 'outcome',
          header: t('audit:outcome'),
          className: 'min-w-32 max-w-60 [overflow-wrap:anywhere]',
          cell: (event) => (
            <div className="space-y-1">
              <StatusBadge {...auditOutcome(event.outcome, t)} />
              {event.reasonCode && (
                <p className="text-xs text-muted-foreground">
                  {/* A label and value pair, so the order never depends on grammar. */}
                  <span className="sr-only">{t('audit:reasonCode2')} </span>
                  {event.reasonCode}
                </p>
              )}
            </div>
          ),
        },
      ]}
      rowActions={(event) => (
        <TableDetailLink
          focusIdentity={`event:${event.id}:detail`}
          to={detailHref(event.id)}
          label={t('audit:viewEventDetailsValue', { v0: event.id })}
        />
      )}
    />
  );
};
