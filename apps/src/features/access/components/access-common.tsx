import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import * as React from 'react';
import { Link, useLocation } from 'react-router';

import { PageContainer } from '@/components/layouts';
import { ApiErrorState, EmptyState, LoadingState } from '@/components/states';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { Capability } from '@/lib/api-contracts';
import type { ApiError } from '@/lib/api-error';
import { useOperationFeedback } from '@/lib/operation-feedback';
import { actorQueryKey, usePropertyContext } from '@/lib/property-context';
import {
  invalidateQueriesAndWait,
  withQueryFeedbackOwner,
} from '@/lib/react-query';
import { useSession } from '@/lib/session/session-provider';
import { useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import { accessApi } from '../api/access';
import { accessListHref } from '../lib/access-navigation';
import {
  capabilityGroup,
  capabilityLabel,
  localCapabilityMetadata,
  moduleLabels,
  permissionGroupLabels,
  permissionGroupModules,
} from '../lib/access-policy';

export const useAccessScope = () => {
  const context = usePropertyContext();
  const session = useSession();
  const propertyId =
    context.selection.kind === 'property' ? context.selection.propertyId : null;
  const global =
    context.selection.kind === 'all' &&
    Boolean(session.actor?.hasGlobalPropertyAccess);
  return {
    context,
    ...session,
    propertyId,
    global,
    ready: context.status === 'ready',
    canUsers: context.can('access.users.manage'),
    canRoles: context.can('access.roles.manage'),
    key: (...parts: unknown[]) =>
      actorQueryKey(session.actor, 'access', propertyId ?? 'global', ...parts),
  };
};
export const useCapabilities = () => {
  const { actor } = useAccessScope();
  const canCatalog = Boolean(
    actor?.hasGlobalPropertyAccess &&
      actor.globalCapabilities.includes('access.roles.manage'),
  );
  const query = useQuery({
    queryKey: actorQueryKey(actor, 'capabilities'),
    queryFn: ({ signal }) => accessApi.capabilities(signal),
    enabled: canCatalog,
  });
  return {
    ...query,
    metadata: canCatalog ? query.data ?? [] : localCapabilityMetadata,
    canCatalog,
  };
};
export const AccessFrame = ({
  children,
  showScope = true,
}: {
  children: React.ReactNode;
  showScope?: boolean;
}) => {
  const { context } = useAccessScope();
  const scopeLabel = context.property
    ? `${context.property.code} · ${context.property.name}`
    : 'Quản trị toàn hệ thống';
  return (
    <PageContainer>
      {showScope && (
        <div
          aria-label="Phạm vi hiện tại"
          className="flex min-w-0 flex-wrap items-center gap-2"
        >
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Phạm vi
          </span>
          <span className="min-w-0 max-w-full rounded-supporting bg-accent px-2.5 py-1 text-sm font-medium text-foreground">
            {scopeLabel}
          </span>
        </div>
      )}
      {children}
    </PageContainer>
  );
};
export const QueryState = ({
  pending,
  error,
  retry,
  notificationOnly = false,
}: {
  pending: boolean;
  error: unknown;
  retry: () => void;
  notificationOnly?: boolean;
}) => {
  if (pending) return <LoadingState />;
  if (error) {
    if (notificationOnly)
      return (
        <Button type="button" variant="outline" onClick={retry}>
          Thử tải lại
        </Button>
      );
    return <ApiErrorState error={error as ApiError} onRetry={retry} />;
  }
  return null;
};
export const MissingRecord = () => (
  <EmptyState
    title="Không tìm thấy dữ liệu"
    description="Dữ liệu không tồn tại hoặc không nằm trong phạm vi truy cập."
  />
);

export const PermissionPicker = ({
  metadata,
  value,
  baseline = [],
  ceiling,
  locked = [],
  disabled,
  onChange,
}: {
  metadata: readonly Capability[];
  value: readonly string[];
  baseline?: readonly string[];
  ceiling: readonly string[];
  locked?: readonly string[];
  disabled?: boolean;
  onChange: (keys: string[]) => void;
}) => {
  const pickerId = React.useId();
  const groups = React.useMemo(() => {
    const modules = [...new Set(metadata.map((item) => item.module))];
    const configured = Object.keys(permissionGroupModules).flatMap((group) =>
      modules.some((module) => capabilityGroup(module) === group)
        ? [group]
        : [],
    );
    const ungrouped = modules.filter(
      (module) => !configured.includes(capabilityGroup(module)),
    );
    return [...configured, ...ungrouped];
  }, [metadata]);
  const initiallyOpen = React.useMemo(
    () =>
      new Set(
        groups.filter((group) => {
          const items = metadata.filter(
            (item) => capabilityGroup(item.module) === group,
          );
          return (
            items.some(
              (item) => value.includes(item.key) || baseline.includes(item.key),
            ) || group === groups[0]
          );
        }),
      ),
    [baseline, groups, metadata, value],
  );
  const [openGroups, setOpenGroups] =
    React.useState<Set<string>>(initiallyOpen);
  const groupSignature = groups.join('|');
  const initializedGroups = React.useRef('');
  React.useEffect(() => {
    if (groupSignature && initializedGroups.current !== groupSignature) {
      initializedGroups.current = groupSignature;
      setOpenGroups(initiallyOpen);
    }
  }, [groupSignature, initiallyOpen]);
  return (
    <div className="divide-y divide-border">
      {groups.map((group) => {
        const items = metadata.filter(
          (item) => capabilityGroup(item.module) === group,
        );
        const selected = items.filter(
          (item) => value.includes(item.key) || baseline.includes(item.key),
        ).length;
        return (
          <details
            key={group}
            open={openGroups.has(group)}
            onToggle={(event) => {
              const next = new Set(openGroups);
              if (event.currentTarget.open) next.add(group);
              else next.delete(group);
              setOpenGroups(next);
            }}
            className="min-w-0 py-3"
          >
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-control p-2 text-section-title outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 truncate">
                {permissionGroupLabels[group] ?? moduleLabels[group] ?? group}
              </span>
              <span className="shrink-0 rounded-supporting bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
                {selected}/{items.length}
              </span>
            </summary>
            <div className="space-y-4 px-2 pb-2 pt-4">
              {[...new Set(items.map((item) => item.module))].map((module) => (
                <fieldset key={module} className="min-w-0 border-0 p-0">
                  <legend className="mb-2 text-sm font-medium">
                    {moduleLabels[module] ?? module}
                  </legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {items
                      .filter((item) => item.module === module)
                      .map((item) => {
                        const inherited = baseline.includes(item.key);
                        const blocked =
                          disabled ||
                          inherited ||
                          locked.includes(item.key) ||
                          (!ceiling.includes(item.key) &&
                            !value.includes(item.key));
                        const label = capabilityLabel(item);
                        const labelId = `${pickerId}-permission-${item.key.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
                        const keyId = `${labelId}-key`;
                        return (
                          <label
                            key={item.key}
                            className="flex min-h-11 items-start gap-2 rounded-control p-2 text-sm hover:bg-secondary/60"
                          >
                            <Checkbox
                              aria-labelledby={`${labelId} ${keyId}`}
                              checked={inherited || value.includes(item.key)}
                              disabled={blocked}
                              onCheckedChange={(checked) =>
                                onChange(
                                  checked
                                    ? [...new Set([...value, item.key])]
                                    : value.filter((key) => key !== item.key),
                                )
                              }
                            />
                            <span className="min-w-0 break-words">
                              <span id={labelId} className="block font-medium">
                                {label}
                              </span>
                              <code
                                id={keyId}
                                className="block break-all text-xs text-muted-foreground"
                              >
                                {item.key}
                              </code>
                              {(inherited ||
                                locked.includes(item.key) ||
                                !ceiling.includes(item.key)) && (
                                <span className="text-xs text-muted-foreground">
                                  {inherited
                                    ? 'Từ vai trò'
                                    : 'Không thể thay đổi'}
                                </span>
                              )}
                            </span>
                          </label>
                        );
                      })}
                  </div>
                </fieldset>
              ))}
            </div>
          </details>
        );
      })}
    </div>
  );
};
export const PermissionPreview = ({
  keys,
  inherited = [],
  additional = [],
}: {
  keys: readonly string[];
  inherited?: readonly string[];
  additional?: readonly string[];
}) => {
  const effective = [...new Set(keys)];
  const inheritedKeys = new Set(inherited);
  const additionalKeys = new Set(additional);
  return (
    <div className="rounded-card bg-muted p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-medium">Quyền hiệu lực</h3>
        <span className="text-sm font-semibold text-foreground">
          {effective.length}
        </span>
      </div>
      {(inherited.length > 0 || additional.length > 0) && (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span>Từ vai trò: {inheritedKeys.size}</span>
          <span>Bổ sung: {additionalKeys.size}</span>
        </div>
      )}
      <details className="mt-3">
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          Xem mã quyền
        </summary>
        <div className="mt-2 flex flex-wrap gap-2">
          {effective.sort().map((key) => (
            <code
              key={key}
              className="break-all rounded-supporting bg-card px-2 py-1 text-xs text-muted-foreground"
            >
              {key}
            </code>
          ))}
        </div>
      </details>
    </div>
  );
};

export const AccessDetailLink = ({
  to,
  label,
  ariaLabel,
}: {
  to: string;
  label: string;
  ariaLabel: string;
}) => (
  <Button asChild variant="link" size="sm">
    <Link aria-label={ariaLabel} to={to}>
      <ArrowRight aria-hidden="true" className="size-4" />
      {label}
    </Link>
  </Button>
);

export const useMutationFeedback = (resource: string) => {
  const { actor, context } = useAccessScope();
  const client = useQueryClient();
  return useOperationFeedback({
    actorId: actor?.id,
    resource: `access:${context.contextSearch}:${resource}`,
    refresh: () =>
      withQueryFeedbackOwner(
        client,
        (query) =>
          query.queryKey[0] === 'actor' && query.queryKey[1] === actor?.id,
        async () => {
          // Revalidate even when another read fails; never retain stale authority.
          const results = await Promise.allSettled([
            invalidateQueriesAndWait(
              client,
              (query) =>
                query.queryKey[0] === 'actor' &&
                query.queryKey[1] === actor?.id,
            ),
            context.revalidate(),
          ]);
          const failed = results.find((result) => result.status === 'rejected');
          if (failed?.status === 'rejected') throw failed.reason;
        },
      ),
  });
};
export const MutationFeedback = ({
  error,
  refreshFailed = false,
  recoveryBusy = false,
  onRecover,
  onReload,
}: {
  error: ApiError | null;
  refreshFailed?: boolean;
  recoveryBusy?: boolean;
  onRecover?: () => Promise<void>;
  onReload: () => void;
}) => {
  const guard = useOptionalUnsavedChanges();
  if (error?.kind === 'forbidden') return <ApiErrorState error={error} />;
  if (error?.kind !== 'concurrency-conflict' && !refreshFailed) return null;
  return (
    <div
      role="region"
      aria-label="Khôi phục dữ liệu"
      className="flex flex-wrap items-center gap-3 rounded-card border border-warning p-3 text-sm"
    >
      <span>
        {refreshFailed
          ? 'Cần xác thực lại dữ liệu và quyền truy cập trước khi tiếp tục.'
          : 'Bản nháp vẫn được giữ. Tải lại dữ liệu để xem phiên bản mới nhất.'}
      </span>
      <Button
        type="button"
        variant="outline"
        disabled={recoveryBusy}
        isLoading={recoveryBusy}
        onClick={() => {
          const recover =
            refreshFailed && onRecover ? () => void onRecover() : onReload;
          if (guard) guard.requestAction(recover);
          else recover();
        }}
      >
        Tải lại dữ liệu
      </Button>
    </div>
  );
};
export const ConfirmChange = ({
  open,
  busy,
  title,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  busy: boolean;
  title: string;
  onCancel: () => void;
  onConfirm: () => void;
}) => (
  <AlertDialog
    open={open}
    onOpenChange={(next) => {
      if (!next && !busy) onCancel();
    }}
  >
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>
          Thay đổi có thể thu hồi quyền truy cập và yêu cầu người dùng đăng nhập
          lại.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel disabled={busy} onClick={onCancel}>
          Hủy
        </AlertDialogCancel>
        <Button
          type="button"
          variant="destructive"
          disabled={busy}
          onClick={onConfirm}
        >
          Xác nhận
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);
export const BackToAccess = ({ compact = false }: { compact?: boolean }) => {
  const { context } = useAccessScope();
  const { search } = useLocation();
  const href = accessListHref(search, context.contextSearch);
  if (compact)
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              asChild
              variant="secondary"
              className="size-11 shrink-0 p-0 md:w-auto md:px-3.5"
            >
              <Link to={href} aria-label="Quay lại danh sách">
                <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                <span className="hidden md:inline">Quay lại</span>
              </Link>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Quay lại danh sách</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  return (
    <Button asChild variant="secondary">
      <Link to={href}>Quay lại danh sách</Link>
    </Button>
  );
};
