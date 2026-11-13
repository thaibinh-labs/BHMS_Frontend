import { useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import * as React from 'react';
import { Link } from 'react-router';

import { DataTable, StatusBadge } from '@/components/data-display';
import { PageShell, PageSection, backToListAction } from '@/components/layouts';
import { ApiErrorState, EmptyState, LoadingState } from '@/components/states';
import { Card } from '@/components/ui/card';
import { standaloneLinkDecoration } from '@/components/ui/link';
import { auditHref } from '@/config/audit-navigation';
import { auditKeys } from '@/features/audit/api/audit-keys';
import type { ApiError } from '@/lib/api-error';
import { useTranslate, useLanguage } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

import { auditApi } from '../api/audit';
import { auditReadPolicy } from '../hooks/use-audit-history';
import { buildAuditChangeRows } from '../lib/audit-access-presentation';
import { auditDate } from '../lib/audit-filters';
import {
  auditActorLabel,
  auditLabel,
  auditOutcome,
  auditCurrentIdentityLabel,
  recordedAuditValue as recorded,
} from '../lib/audit-presentation';

import { AuditAccessSnapshot } from './audit-access-snapshot';
import { AuditChangeValue } from './audit-change-value';
import { useAuditInvestigation } from './audit-investigation';

const DetailSection = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <Card className="min-w-0 p-card">
    <PageSection title={title}>
      <div className="min-w-0 border-t pt-form">{children}</div>
    </PageSection>
  </Card>
);

const Fact = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <div className="grid min-w-0 gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-baseline sm:gap-4">
    <dt className="text-sm text-muted-foreground">{label}</dt>
    <dd className="min-w-0 whitespace-pre-wrap text-sm font-medium [overflow-wrap:anywhere]">
      {children}
    </dd>
  </div>
);

const relatedLink = `inline-flex min-h-11 items-center rounded-control text-sm font-medium text-primary ${standaloneLinkDecoration} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`;

export const AuditEventDetail = () => {
  const t = useTranslate();
  const language = useLanguage();
  const { actor } = useSession();
  const { location, history, deny } = useAuditInvestigation();

  const eventId = location.eventId!;

  React.useLayoutEffect(() => {
    document
      .querySelector('[data-page-frame]')
      ?.scrollIntoView({ block: 'start' });
  }, [eventId]);

  const query = useQuery({
    ...auditReadPolicy,
    staleTime: 0,
    refetchOnMount: 'always',
    queryKey: auditKeys.detail(actor, location.propertyId, eventId),
    queryFn: async ({ signal }) => {
      try {
        return await auditApi.detail(eventId, {
          signal,
          propertyId: location.propertyId,
        });
      } catch (error) {
        if ([401, 403].includes((error as ApiError).status ?? 0))
          deny(error as ApiError);
        throw error;
      }
    },
  });

  const detail = query.isError || query.isFetching ? undefined : query.data;
  const event = detail?.event;

  const changePresentation = React.useMemo(
    () =>
      detail
        ? buildAuditChangeRows(
            detail.event,
            detail.changes,
            detail.references,
            t,
          )
        : null,
    [detail, t],
  );

  const hasActorName =
    event?.actor.kind === 'User' &&
    Boolean(event.actor.id && event.actor.currentDisplayName?.trim());
  const back = auditHref({ ...location, eventId: undefined });

  const investigationHref = (
    filters: typeof location.filters,
    range: typeof location.range,
  ) =>
    auditHref({
      propertyId: location.propertyId,
      filters,
      range,
      returnTo: location.returnTo,
    });

  return (
    <PageShell
      title={t('common:eventDetails')}
      contentWidth="wide"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('common:auditLog'), href: back },
        { label: t('common:eventDetails') },
      ]}
      actions={[backToListAction(back, t)]}
    >
      <div
        role="region"
        aria-label={t('common:eventDetails')}
        className="min-w-0 space-y-section"
      >
        {query.isFetching && <LoadingState label={t('audit:loadingEvent')} />}
        {query.isError &&
          ((query.error as ApiError).status === 404 ? (
            <EmptyState
              title={t('audit:cannotViewEvent')}
              description={t(
                'audit:theEventDoesNotExistOrIsOutsideYourPermitted',
              )}
            />
          ) : (
            <ApiErrorState
              error={query.error as ApiError}
              onRetry={() => void query.refetch()}
            />
          ))}
        {detail && event && (
          <>
            <DetailSection title={t('audit:eventInformation')}>
              <dl className="divide-y">
                <Fact label={t('audit:action')}>
                  {auditLabel(
                    history.metadata.data,
                    'actions',
                    event.action,
                    t,
                  )}
                </Fact>
                <Fact label={t('audit:outcome')}>
                  <StatusBadge {...auditOutcome(event.outcome, t)} />
                </Fact>
                <Fact label={t('audit:time')}>
                  <time dateTime={event.occurredAtUtc}>
                    {auditDate(event.occurredAtUtc, language)} (UTC+07:00)
                  </time>
                </Fact>
                <Fact label={t('audit:resourceType')}>
                  {auditLabel(
                    history.metadata.data,
                    'resourceTypes',
                    event.resource.type,
                    t,
                  )}
                </Fact>
                <Fact label={t('audit:resource')}>
                  {event.resource.reference?.trim()
                    ? event.resource.reference
                    : auditCurrentIdentityLabel(event.resource.current) ??
                      t('audit:notRecorded')}
                  {event.resource.reference?.trim() &&
                    auditCurrentIdentityLabel(event.resource.current) && (
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {t('audit:current')}{' '}
                        {auditCurrentIdentityLabel(event.resource.current)}
                      </span>
                    )}
                </Fact>
                <Fact label={t('audit:scope')}>
                  {event.property
                    ? auditCurrentIdentityLabel(event.property.current) ??
                      t('audit:notRecorded')
                    : t('audit:systemWide')}
                </Fact>
                <Fact label={t('audit:actor')}>
                  <div className="flex min-w-0 flex-wrap items-center gap-x-3">
                    <span className="min-w-0 [overflow-wrap:anywhere]">
                      {hasActorName || event.actor.kind === 'System'
                        ? auditActorLabel(event, t)
                        : t('audit:notRecorded')}
                    </span>
                    <AuditAccessSnapshot detail={detail} />
                  </div>
                </Fact>
                {event.reasonCode !== null && (
                  <Fact label={t('audit:reasonCode')}>
                    {recorded(event.reasonCode, t)}
                  </Fact>
                )}
              </dl>
            </DetailSection>
            <DetailSection title={t('audit:changes')}>
              {changePresentation?.rows.length ? (
                <div className="space-y-3">
                  {changePresentation.hasCurrentLabels && (
                    <p className="text-xs text-muted-foreground">
                      {t(
                        'audit:propertyRoleAndStaffNamesInPermissionDetailsAreTheir',
                      )}
                    </p>
                  )}
                  <DataTable
                    label={t('audit:eventChanges')}
                    data={changePresentation.rows}
                    getRowId={(change) => change.rowId}
                    columns={[
                      {
                        id: 'name',
                        header: t('audit:field'),
                        className:
                          'w-1/5 min-w-40 max-w-60 align-top [overflow-wrap:anywhere]',
                        cell: (change) => change.label,
                      },
                      {
                        id: 'before',
                        header: t('common:previous'),
                        className:
                          'w-2/5 min-w-52 align-top [overflow-wrap:anywhere]',
                        cell: (change) => (
                          <AuditChangeValue value={change.before} />
                        ),
                      },
                      {
                        id: 'after',
                        header: 'Sau',
                        className:
                          'w-2/5 min-w-52 align-top [overflow-wrap:anywhere]',
                        cell: (change) => (
                          <AuditChangeValue value={change.after} />
                        ),
                      },
                    ]}
                  />
                  {changePresentation.technicalRows.length > 0 && (
                    <details
                      key={event.id}
                      className="group border-t border-border pt-2"
                    >
                      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-control text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden">
                        <ChevronRight
                          aria-hidden="true"
                          className="size-4 shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none"
                        />
                        {t('audit:technicalDetails')}
                      </summary>
                      <div className="mt-2">
                        <DataTable
                          label={t('audit:technicalChangeValues')}
                          data={changePresentation.technicalRows}
                          getRowId={(change) => change.rowId}
                          columns={[
                            {
                              id: 'name',
                              header: t('audit:field'),
                              className: 'w-1/5 min-w-40 align-top',
                              cell: (change) => <code>{change.name}</code>,
                            },
                            {
                              id: 'before',
                              header: t('common:previous'),
                              className: 'w-2/5 min-w-52 align-top',
                              cell: (change) => (
                                <code className="whitespace-pre-wrap break-all text-xs">
                                  {recorded(change.before, t)}
                                </code>
                              ),
                            },
                            {
                              id: 'after',
                              header: 'Sau',
                              className: 'w-2/5 min-w-52 align-top',
                              cell: (change) => (
                                <code className="whitespace-pre-wrap break-all text-xs">
                                  {recorded(change.after, t)}
                                </code>
                              ),
                            },
                          ]}
                        />
                      </div>
                    </details>
                  )}
                </div>
              ) : (
                <p className="text-sm">{t('audit:noChangesRecorded')}</p>
              )}
            </DetailSection>
            <DetailSection title={t('audit:additionalInformation')}>
              <dl className="divide-y">
                <Fact label={t('audit:businessReason')}>
                  {detail.isBusinessReasonRedacted
                    ? t('audit:reasonHidden')
                    : recorded(detail.businessReason, t)}
                </Fact>
                <Fact label={t('audit:relatedInvestigation')}>
                  <div className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-1">
                    {event.resource.id && (
                      <Link
                        className={relatedLink}
                        to={investigationHref(
                          {
                            resourceType: event.resource.type,
                            resourceId: event.resource.id,
                          },
                          'history',
                        )}
                      >
                        {t('audit:resourceHistory')}
                      </Link>
                    )}
                    {event.workflowReference && (
                      <Link
                        className={relatedLink}
                        to={investigationHref(
                          { workflowReference: event.workflowReference },
                          'history',
                        )}
                      >
                        {t('audit:workflowHistory')}
                      </Link>
                    )}
                    {event.actor.kind === 'User' && event.actor.id && (
                      <Link
                        className={relatedLink}
                        to={investigationHref(
                          { actorId: event.actor.id },
                          'recent',
                        )}
                      >
                        {t('audit:actorActions7Days')}
                      </Link>
                    )}
                    {!event.resource.id &&
                      !event.workflowReference &&
                      !event.actor.id && (
                        <p className="text-sm">
                          {t('audit:noRelatedReferencesRecorded')}
                        </p>
                      )}
                  </div>
                </Fact>
              </dl>
            </DetailSection>
          </>
        )}
      </div>
    </PageShell>
  );
};
