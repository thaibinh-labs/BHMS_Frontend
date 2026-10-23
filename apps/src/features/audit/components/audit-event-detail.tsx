import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { Link } from 'react-router';

import { DataTable, StatusBadge } from '@/components/data-display';
import { PageShell, PageSection, backToListAction } from '@/components/layouts';
import { ApiErrorState, EmptyState, LoadingState } from '@/components/states';
import { Card } from '@/components/ui/card';
import { auditHref } from '@/config/audit-navigation';
import type { ApiError } from '@/lib/api-error';
import { usePropertyContext } from '@/lib/property-context';
import { auditKeys } from '@/lib/query-keys';
import { useSession } from '@/lib/session/session-provider';

import { auditApi } from '../api/audit';
import { auditReadPolicy } from '../hooks/use-audit-history';
import { auditDate } from '../lib/audit-filters';
import {
  auditActorLabel,
  auditLabel,
  auditOutcome,
  recordedAuditValue as recorded,
} from '../lib/audit-presentation';

import { useAuditInvestigation } from './audit-investigation';

const DetailSection = ({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) => (
  <Card className="min-w-0 p-card">
    <PageSection title={title} description={description}>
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
  <div className="grid min-w-0 gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
    <dt className="text-sm text-muted-foreground">{label}</dt>
    <dd className="min-w-0 whitespace-pre-wrap text-sm font-medium [overflow-wrap:anywhere]">
      {children}
    </dd>
  </div>
);
const relatedLink =
  'inline-flex min-h-11 items-center rounded-control text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export const AuditEventDetail = () => {
  const { actor } = useSession();
  const context = usePropertyContext();
  const { location, history, names, deny } = useAuditInvestigation();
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
      title="Chi tiết sự kiện"
      contentWidth="wide"
      headingPresentation="compact"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: 'Nhật ký', href: back },
        { label: 'Chi tiết sự kiện' },
      ]}
      actions={[backToListAction(back)]}
    >
      <div
        role="region"
        aria-label="Chi tiết sự kiện"
        className="min-w-0 space-y-section"
      >
        {query.isFetching && <LoadingState label="Đang tải sự kiện" />}
        {query.isError &&
          ((query.error as ApiError).status === 404 ? (
            <EmptyState
              title="Không thể xem sự kiện"
              description="Sự kiện không tồn tại hoặc không thuộc phạm vi được phép xem."
            />
          ) : (
            <ApiErrorState
              error={query.error as ApiError}
              onRetry={() => void query.refetch()}
            />
          ))}
        {detail && event && (
          <>
            <div className="grid min-w-0 items-start gap-section xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:items-stretch">
              <DetailSection title="Thông tin sự kiện">
                <dl className="divide-y">
                  <Fact label="Hành động">
                    {auditLabel(history.metadata.data, 'actions', event.action)}
                  </Fact>
                  <Fact label="Kết quả">
                    <StatusBadge {...auditOutcome(event.outcome)} />
                  </Fact>
                  <Fact label="Thời điểm">
                    <time dateTime={event.occurredAtUtc}>
                      {auditDate(event.occurredAtUtc)} (UTC+07:00)
                    </time>
                  </Fact>
                  <Fact label="Loại tài nguyên">
                    {auditLabel(
                      history.metadata.data,
                      'resourceTypes',
                      event.resourceType,
                    )}
                  </Fact>
                  <Fact label="Tài nguyên">
                    {recorded(event.resourceReference)}
                  </Fact>
                  <Fact label="Phạm vi">
                    {!event.propertyId
                      ? 'Toàn hệ thống'
                      : context.property?.id === event.propertyId
                        ? `${context.property.code} · ${context.property.name}`
                        : `ID khu trọ: ${event.propertyId}`}
                  </Fact>
                  <Fact label="Tác nhân">{auditActorLabel(event, names)}</Fact>
                </dl>
              </DetailSection>
              <DetailSection
                title="Quyền tác nhân tại thời điểm sự kiện"
                description="Thông tin lịch sử, không dùng để xác định quyền hiện tại."
              >
                {detail.isActorAccessRedacted && (
                  <p className="mb-3 text-sm">
                    Một phần thông tin quyền đã được ẩn.
                  </p>
                )}
                <dl className="divide-y">
                  <Fact label="Vai trò">
                    {detail.actor.roles.length ? (
                      <ul className="space-y-2">
                        {detail.actor.roles.map((role) => (
                          <li key={role.id}>
                            {role.name || 'Tên vai trò được ẩn'}
                            <span className="block text-xs font-normal text-muted-foreground">
                              {role.id}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : detail.isActorAccessRedacted ? (
                      'Không có vai trò được phép hiển thị.'
                    ) : (
                      'Không ghi nhận vai trò.'
                    )}
                  </Fact>
                  <Fact label="Quyền">
                    {detail.actor.capabilities.length ? (
                      <ul className="space-y-2">
                        {detail.actor.capabilities.map((capability) => (
                          <li key={capability}>{capability}</li>
                        ))}
                      </ul>
                    ) : detail.isActorAccessRedacted ? (
                      'Không có quyền được phép hiển thị.'
                    ) : (
                      'Không ghi nhận quyền.'
                    )}
                  </Fact>
                </dl>
              </DetailSection>
            </div>
            <DetailSection
              title="Thay đổi"
              description="Các dấu Changed, Created, set/unset là giá trị đã rút gọn; không biểu thị nội dung gốc."
            >
              {detail.changes.length ? (
                <DataTable
                  label="Thay đổi của sự kiện"
                  data={detail.changes.map((change, index) => ({
                    ...change,
                    rowId: index,
                  }))}
                  getRowId={(change) => String(change.rowId)}
                  columns={[
                    {
                      id: 'name',
                      header: 'Trường',
                      className: 'min-w-40 max-w-60 [overflow-wrap:anywhere]',
                      cell: (change) => change.name,
                    },
                    {
                      id: 'before',
                      header: 'Trước',
                      className:
                        'min-w-52 max-w-96 whitespace-pre-wrap [overflow-wrap:anywhere]',
                      cell: (change) =>
                        change.isRedacted
                          ? 'Nội dung thay đổi được ẩn.'
                          : recorded(change.before),
                    },
                    {
                      id: 'after',
                      header: 'Sau',
                      className:
                        'min-w-52 max-w-96 whitespace-pre-wrap [overflow-wrap:anywhere]',
                      cell: (change) =>
                        change.isRedacted ? 'Được ẩn' : recorded(change.after),
                    },
                  ]}
                />
              ) : (
                <p className="text-sm">Không ghi nhận thay đổi.</p>
              )}
            </DetailSection>
            <DetailSection title="Lý do nghiệp vụ">
              <p className="whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">
                {detail.isBusinessReasonRedacted
                  ? 'Lý do được ẩn.'
                  : recorded(detail.businessReason)}
              </p>
            </DetailSection>
            <DetailSection
              title="Điều tra liên quan"
              description="Chỉ bao gồm sự kiện được phép xem trong phạm vi hiện tại. Tài nguyên chính xác không bao gồm các tài nguyên con."
            >
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {event.resourceId && (
                  <Link
                    className={relatedLink}
                    to={investigationHref(
                      {
                        resourceType: event.resourceType,
                        resourceId: event.resourceId,
                      },
                      'history',
                    )}
                  >
                    Lịch sử tài nguyên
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
                    Lịch sử workflow
                  </Link>
                )}
                {event.actorKind === 'User' && event.actorId && (
                  <Link
                    className={relatedLink}
                    to={investigationHref({ actorId: event.actorId }, 'recent')}
                  >
                    Thao tác của tác nhân · 7 ngày
                  </Link>
                )}
                {!event.resourceId &&
                  !event.workflowReference &&
                  !event.actorId && (
                    <p className="text-sm">
                      Không ghi nhận tham chiếu liên quan.
                    </p>
                  )}
              </div>
            </DetailSection>
            <DetailSection title="Thông tin kỹ thuật">
              <dl className="divide-y">
                <Fact label="ID sự kiện">{event.id}</Fact>
                <Fact label="Mã hành động">{event.action}</Fact>
                <Fact label="Mã loại tài nguyên">{event.resourceType}</Fact>
                <Fact label="ID tài nguyên">{recorded(event.resourceId)}</Fact>
                <Fact label="ID khu trọ">{recorded(event.propertyId)}</Fact>
                <Fact label="Loại tác nhân">{event.actorKind}</Fact>
                <Fact label="ID tác nhân">{recorded(event.actorId)}</Fact>
                <Fact label="Workflow">
                  {recorded(event.workflowReference)}
                </Fact>
                <Fact label="Mã lý do">{recorded(event.reasonCode)}</Fact>
                <Fact label="Quyền yêu cầu khi ghi nhận">
                  {recorded(detail.requiredCapability)}
                </Fact>
                <Fact label="Trace ID">{recorded(detail.traceId)}</Fact>
              </dl>
            </DetailSection>
          </>
        )}
      </div>
    </PageShell>
  );
};
