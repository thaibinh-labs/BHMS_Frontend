import { ArrowLeft, RefreshCw, X } from 'lucide-react';
import * as React from 'react';

import { PageShell, PageContent, ContentActionBar } from '@/components/layouts';
import { ApiErrorState, EmptyState, LoadingState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { auditHref } from '@/config/audit-navigation';
import { uuidSchema } from '@/lib/api-contracts';
import {
  auditFieldErrors,
  type AuditFilters as Filters,
} from '@/lib/audit-search';

import { auditDate, auditFilterLabels } from '../lib/audit-filters';
import { auditLabel } from '../lib/audit-presentation';
import { auditResourceSelection } from '../lib/audit-resource-selection';

import { AuditFilters } from './audit-filters';
import { useAuditInvestigation } from './audit-investigation';
import { AuditResourceIdentity } from './audit-resource-identity';
import { AuditResults } from './audit-results';

export const AuditWorkspace = () => {
  const {
    location,
    history,
    names,
    rememberActor,
    deny,
    commit,
    reset,
    resetBaseline,
    listPosition,
  } = useAuditInvestigation();
  const workspace = React.useRef<HTMLDivElement>(null);
  const results = React.useRef<HTMLElement>(null);
  const fingerprint = JSON.stringify([location.range, location.filters]);
  const chipFocus = React.useRef<{ next?: string; field: string } | null>(null);
  React.useLayoutEffect(() => {
    const pending = chipFocus.current;
    if (!pending) return;
    chipFocus.current = null;
    const next = Array.from(
      workspace.current?.querySelectorAll<HTMLButtonElement>(
        '[data-audit-chip]',
      ) ?? [],
    ).find((button) => button.dataset.auditChip === pending.next);
    const fallback =
      document.getElementById(`audit-${pending.field}`) ??
      Array.from(
        workspace.current?.querySelectorAll<HTMLInputElement>('input[name]') ??
          [],
      ).find((input) => input.name === pending.field) ??
      document.getElementById('audit-period');
    const visibleFallback = fallback?.closest('[hidden]')
      ? document.getElementById('audit-advanced-toggle')
      : fallback;
    (next ?? visibleFallback)?.focus();
  }, [fingerprint]);
  React.useLayoutEffect(() => {
    const scroller = document.scrollingElement ?? document.documentElement;
    const currentWorkspace = workspace.current;
    const saved = listPosition.current;
    if (saved?.fingerprint === fingerprint) {
      const tableScroller = currentWorkspace
        ?.querySelector('table')
        ?.closest<HTMLElement>('[role="region"]');
      if (tableScroller) tableScroller.scrollLeft = saved.left;
      const link = Array.from(
        workspace.current?.querySelectorAll<HTMLAnchorElement>('a') ?? [],
      ).find(
        (item) =>
          item.getAttribute('href') === saved.href &&
          (item.getAttribute('aria-label') ?? undefined) === saved.label,
      );
      link?.focus({ preventScroll: true });
      scroller.scrollTop = saved.top;
    } else
      workspace.current
        ?.closest('[data-page-frame]')
        ?.scrollIntoView({ block: 'start' });

    return () => {
      const active = document.activeElement;
      listPosition.current = {
        fingerprint,
        top: scroller.scrollTop,
        left:
          currentWorkspace
            ?.querySelector('table')
            ?.closest<HTMLElement>('[role="region"]')?.scrollLeft ?? 0,
        href:
          active instanceof HTMLAnchorElement
            ? active.getAttribute('href') ?? undefined
            : undefined,
        label:
          active instanceof HTMLAnchorElement
            ? active.getAttribute('aria-label') ?? undefined
            : undefined,
      };
    };
  }, [fingerprint, listPosition]);
  const serverErrors = React.useMemo(
    () =>
      history.error?.status === 400 && !history.cursorFailed
        ? auditFieldErrors(history.error)
        : {},
    [history.error, history.cursorFailed],
  );

  const remove = (key: keyof Filters | 'period') => {
    const chips = Array.from(
      workspace.current?.querySelectorAll<HTMLButtonElement>(
        '[data-audit-chip]',
      ) ?? [],
    );
    const index = chips.findIndex((button) => button.dataset.auditChip === key);
    chipFocus.current = {
      next:
        chips[index + 1]?.dataset.auditChip ??
        chips[index - 1]?.dataset.auditChip,
      field:
        key === 'actorId'
          ? 'actor'
          : key === 'resourceId'
            ? 'resourceType'
            : key,
    };
    const filters = { ...location.filters };
    let range = location.range;
    if (key === 'period') {
      delete filters.fromUtc;
      delete filters.toUtc;
      range = 'recent';
    } else delete filters[key];
    if (key === 'resourceType') delete filters.resourceId;
    if (
      range === 'history' &&
      !filters.resourceId &&
      !filters.workflowReference
    )
      range = 'recent';
    commit({ propertyId: location.propertyId, filters, range });
  };

  const refresh = () => {
    history.restart();
  };

  const filterValue = (key: string, value: string) => {
    if (key === 'actorId')
      return names[value] && !uuidSchema.safeParse(names[value]).success
        ? names[value]
        : 'Tác nhân đã chọn';
    if (key === 'workflowReference' && uuidSchema.safeParse(value).success)
      return 'Luồng đã chọn';
    const type =
      key === 'action'
        ? 'actions'
        : key === 'resourceType'
          ? 'resourceTypes'
          : key === 'actorKind'
            ? 'actorKinds'
            : key === 'outcome'
              ? 'outcomes'
              : undefined;

    return type ? auditLabel(history.metadata.data, type, value) : value;
  };

  const appliedFilters = Object.entries(location.filters).filter(
    ([key, value]) =>
      value !== undefined &&
      !['propertyId', 'fromUtc', 'toUtc'].includes(key) &&
      (key !== 'limit' || value !== 50),
  );
  const resourceSelection = location.filters.resourceId
    ? auditResourceSelection(
        history.error || history.query.isFetching
          ? []
          : history.page?.items ?? [],
        location.filters.resourceType ?? '',
        location.filters.resourceId,
      )
    : undefined;

  return (
    <PageShell
      title="Nhật ký"
      breadcrumbs={[{ label: 'BHMS', href: '/app' }, { label: 'Nhật ký' }]}
      actions={
        location.returnTo
          ? [
              {
                id: 'return-resource',
                kind: 'link',
                label: 'Quay lại tài nguyên',
                shortLabel: 'Quay lại',
                icon: <ArrowLeft aria-hidden="true" />,
                to: location.returnTo,
              },
            ]
          : []
      }
    >
      <PageContent>
        <div ref={workspace} className="min-w-0 space-y-section">
          <ContentActionBar
            controls={
              <AuditFilters
                key={fingerprint}
                location={location}
                apply={commit}
                reset={reset}
                resetBaseline={resetBaseline}
                metadata={history.metadata.data}
                metadataError={history.metadata.isError}
                metadataLoading={history.metadata.isPending}
                retryMetadata={() => void history.metadata.refetch()}
                busy={history.query.isFetching}
                serverErrors={serverErrors}
                actorNames={names}
                rememberActor={rememberActor}
                deny={deny}
                resourceSelection={resourceSelection}
                appliedFilters={(editResourceId) =>
                  (appliedFilters.length > 0 ||
                    location.range === 'custom') && (
                    <div
                      aria-label="Bộ lọc đã áp dụng"
                      className="flex flex-wrap gap-1.5"
                    >
                      {appliedFilters.map(([key, value]) =>
                        key === 'resourceId' && resourceSelection ? (
                          <AuditResourceIdentity
                            key={key}
                            selection={resourceSelection}
                            typeLabel={auditLabel(
                              history.metadata.data,
                              'resourceTypes',
                              resourceSelection.type,
                            )}
                            onEdit={editResourceId}
                            onRemove={() => remove('resourceId')}
                          />
                        ) : (
                          <Button
                            key={key}
                            data-audit-chip={key}
                            type="button"
                            variant="secondary"
                            className="h-auto min-h-11 max-w-full whitespace-normal px-2 py-1 text-left text-xs sm:min-h-8"
                            onClick={() => remove(key as keyof Filters)}
                          >
                            <span className="min-w-0 break-all">
                              {key === 'resourceId'
                                ? 'Tài nguyên'
                                : auditFilterLabels[key as keyof Filters]}
                              : {filterValue(key, String(value))}
                            </span>
                            <X aria-hidden="true" className="size-3 shrink-0" />
                            <span className="sr-only">
                              Xóa {auditFilterLabels[key as keyof Filters]}
                            </span>
                          </Button>
                        ),
                      )}
                      {location.range === 'custom' && (
                        <Button
                          type="button"
                          variant="secondary"
                          data-audit-chip="period"
                          className="h-auto min-h-11 max-w-full whitespace-normal px-2 py-1 text-left text-xs sm:min-h-8"
                          onClick={() => remove('period')}
                        >
                          <span className="min-w-0 break-all">
                            Khoảng thời gian: Tùy chọn
                          </span>
                          <X aria-hidden="true" className="size-3 shrink-0" />
                          <span className="sr-only">
                            Xóa khoảng thời gian tùy chọn
                          </span>
                        </Button>
                      )}
                    </div>
                  )
                }
                effectiveDates={
                  history.page
                    ? {
                        fromUtc: history.page.effectiveFromUtc,
                        toUtc: history.page.effectiveToUtc,
                      }
                    : undefined
                }
              />
            }
          />
          <section
            ref={results}
            tabIndex={-1}
            aria-label="Kết quả nhật ký"
            className="min-w-0 space-y-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0 space-y-2">
                {history.page && (
                  <p
                    className="break-words text-sm text-muted-foreground"
                    aria-label="Khoảng thời gian hiệu lực"
                  >
                    {history.page.effectiveFromUtc
                      ? `${auditDate(history.page.effectiveFromUtc)} đến trước ${auditDate(history.page.effectiveToUtc)}`
                      : `Toàn bộ lịch sử đã ghi nhận đến trước ${auditDate(history.page.effectiveToUtc)}`}
                  </p>
                )}
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={refresh}
                className="ml-auto min-h-11"
                disabled={history.query.isFetching}
                icon={<RefreshCw aria-hidden="true" className="size-4" />}
                isLoading={history.query.isFetching}
              >
                Làm mới
              </Button>
            </div>
            {history.cursorFailed ? (
              <div role="alert" className="space-y-2 rounded-card border p-4">
                <p>
                  Phiên tra cứu đã hết hiệu lực. Giữ bộ lọc và bắt đầu lại để
                  xem lịch sử hiện tại.
                </p>
                <Button type="button" onClick={history.restart}>
                  Bắt đầu lại tra cứu
                </Button>
              </div>
            ) : (
              history.error && (
                <ApiErrorState
                  error={history.error}
                  onRetry={() => {
                    if (history.page) void history.next();
                    else void history.query.refetch();
                  }}
                />
              )
            )}
            {history.query.isPending && (
              <LoadingState label="Đang tải lịch sử thao tác" />
            )}
            {history.page &&
              (history.page.items.length ? (
                <AuditResults
                  events={history.page.items}
                  metadata={history.metadata.data}
                  detailHref={(eventId) => auditHref({ ...location, eventId })}
                />
              ) : (
                <EmptyState
                  title="Không có sự kiện phù hợp"
                  description="Không có sự kiện trong phạm vi và khoảng thời gian này. Hãy điều chỉnh bộ lọc hoặc xem khoảng thời gian khác."
                />
              ))}
            {!history.query.isPending && (
              <p role="status" className="text-sm text-muted-foreground">
                {history.query.isFetching
                  ? 'Đang tải nhật ký…'
                  : history.page
                    ? `${history.page.items.length} sự kiện trong lượt hiển thị`
                    : ''}
              </p>
            )}
            {history.page && (
              <nav
                aria-label="Điều hướng lịch sử"
                className="flex flex-wrap items-center justify-between gap-3"
              >
                <Button
                  type="button"
                  variant="outline"
                  disabled={history.index === 0 || history.query.isFetching}
                  onClick={() => {
                    history.previous();
                    results.current?.focus();
                  }}
                >
                  Trước
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={
                    !history.canNext ||
                    history.query.isFetching ||
                    history.cursorFailed
                  }
                  onClick={() =>
                    void history.next().then(() => results.current?.focus())
                  }
                >
                  Tiếp
                </Button>
              </nav>
            )}
          </section>
        </div>
      </PageContent>
    </PageShell>
  );
};
