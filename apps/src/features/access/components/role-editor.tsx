import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate, useParams } from 'react-router';
import { z } from 'zod';

import { FormActionBar } from '@/components/layouts';
import { ForbiddenState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/form/switch';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  uuidSchema,
  type AccessRole,
  type Capability,
} from '@/lib/api-contracts';
import type { ApiError } from '@/lib/api-error';
import {
  handleSubmitWithFeedback,
  reportInvalidForm,
} from '@/lib/form-feedback';
import { refetchQueryData } from '@/lib/react-query';
import { useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import { accessApi } from '../api/access';
import {
  accessRecoveryRequired,
  useAccessFormState,
} from '../lib/access-form-state';
import { accessDetailHref, accessListHref } from '../lib/access-navigation';
import {
  capabilityProblem,
  unknownCapabilities,
  capabilityGroup,
  capabilityLabel,
  fitsCeiling,
  moduleLabels,
  permissionGroupLabels,
  permissionGroupModules,
  protectedCapabilities,
  resultingPermissions,
  samePermissions,
} from '../lib/access-policy';

import {
  UnknownPermissions,
  ConfirmChange,
  MissingRecord,
  MutationFeedback,
  QueryState,
  useAccessScope,
  useCapabilities,
  useMutationFeedback,
} from './access-common';
import { AccessPage } from './access-page';
import {
  applyServerErrors,
  FieldError,
  useEditorAuthority,
} from './editor-form';

const RolePermissionMatrix = ({
  metadata,
  value,
  ceiling,
  locked = [],
  disabled = false,
  invalid,
  onChange,
}: {
  metadata: readonly Capability[];
  value: readonly string[];
  ceiling: readonly string[];
  locked?: readonly string[];
  disabled?: boolean;
  invalid?: boolean;
  onChange: (keys: string[]) => void;
}) => {
  const modules = React.useMemo(
    () => [...new Set(metadata.map((item) => item.module))],
    [metadata],
  );
  const groups = React.useMemo(() => {
    const configuredGroups = Object.keys(permissionGroupModules).filter(
      (group) => modules.some((module) => capabilityGroup(module) === group),
    );
    const ungroupedModules = modules.filter(
      (module) => !configuredGroups.includes(capabilityGroup(module)),
    );
    return [...configuredGroups, ...ungroupedModules];
  }, [modules]);
  const [statusFilter, setStatusFilter] = React.useState<
    'all' | 'granted' | 'ungranted'
  >('all');
  const [query, setQuery] = React.useState('');
  const [showCodes, setShowCodes] = React.useState(false);
  const [collapsedMatches, setCollapsedMatches] = React.useState<Set<string>>(
    new Set(),
  );
  React.useEffect(() => {
    setCollapsedMatches(new Set());
  }, [query, statusFilter]);
  const initiallyOpen = React.useMemo(
    () =>
      new Set(
        groups.filter(
          (group, index) =>
            index === 0 ||
            metadata.some(
              (item) =>
                capabilityGroup(item.module) === group &&
                value.includes(item.key),
            ),
        ),
      ),
    [groups, metadata, value],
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
  const normalizedQuery = query.trim().toLocaleLowerCase('vi-VN');
  const isFiltering = Boolean(normalizedQuery) || statusFilter !== 'all';
  const filteredGroups = groups
    .map((group) => {
      const groupLabel =
        permissionGroupLabels[group] ?? moduleLabels[group] ?? group;
      const modulesInGroup = [
        ...new Set(
          metadata
            .filter((item) => capabilityGroup(item.module) === group)
            .map((item) => item.module),
        ),
      ];
      const modules = modulesInGroup
        .map((module) => {
          const moduleLabel = moduleLabels[module] ?? module;
          const items = metadata.filter((item) => {
            if (item.module !== module) return false;
            const granted = value.includes(item.key);
            const statusMatches =
              statusFilter === 'all' ||
              (statusFilter === 'granted' ? granted : !granted);
            const permissionText = [capabilityLabel(item), item.key]
              .join(' ')
              .toLocaleLowerCase('vi-VN');
            const textMatches =
              !normalizedQuery ||
              groupLabel.toLocaleLowerCase('vi-VN').includes(normalizedQuery) ||
              moduleLabel
                .toLocaleLowerCase('vi-VN')
                .includes(normalizedQuery) ||
              permissionText.includes(normalizedQuery);
            return statusMatches && textMatches;
          });
          return { module, items };
        })
        .filter(({ items }) => items.length > 0);
      return { group, modules };
    })
    .filter(({ modules }) => modules.length > 0);
  const filteredCount = filteredGroups.reduce(
    (count, group) =>
      count +
      group.modules.reduce(
        (moduleCount, module) => moduleCount + module.items.length,
        0,
      ),
    0,
  );

  const toggle = (item: Capability, checked: boolean) =>
    onChange(
      checked
        ? [...new Set([...value, item.key])]
        : value.filter((key) => key !== item.key),
    );

  return (
    <section className="min-w-0 space-y-3" aria-label="Quyền vai trò">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-muted-foreground" aria-live="polite">
            {filteredCount} quyền
          </span>
          <label
            htmlFor="role-show-codes"
            className="flex min-h-11 cursor-pointer items-center gap-2 text-sm"
          >
            <Checkbox
              id="role-show-codes"
              checked={showCodes}
              onCheckedChange={(checked) => setShowCodes(checked === true)}
            />
            Hiện mã quyền
          </label>
        </div>
        <div className="flex w-full flex-wrap items-end justify-end gap-2 sm:w-auto">
          <label
            htmlFor="role-permission-query"
            className="grid w-full gap-1.5 text-sm sm:w-72"
          >
            Tìm theo tên hoặc mã quyền
            <Input
              id="role-permission-query"
              className="w-full"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Ví dụ: Quản lý hoặc tenant.manage"
              aria-label="Tìm theo tên hoặc mã quyền"
            />
          </label>
          <label
            htmlFor="role-permission-status"
            className="grid w-full gap-1.5 text-sm sm:w-44"
          >
            Trạng thái cấp quyền
            <Select
              value={statusFilter}
              onValueChange={(next) =>
                setStatusFilter(next as typeof statusFilter)
              }
            >
              <SelectTrigger
                id="role-permission-status"
                className="w-full"
                aria-label="Lọc theo trạng thái cấp quyền"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả quyền</SelectItem>
                <SelectItem value="granted">Đã cấp</SelectItem>
                <SelectItem value="ungranted">Chưa cấp</SelectItem>
              </SelectContent>
            </Select>
          </label>
        </div>
      </div>
      <div className="min-w-0 divide-y divide-border rounded-card border border-border bg-card">
        {filteredGroups.map(({ group, modules: filteredModules }) => {
          const selected = metadata.filter(
            (item) =>
              capabilityGroup(item.module) === group &&
              value.includes(item.key),
          ).length;
          const total = metadata.filter(
            (item) => capabilityGroup(item.module) === group,
          ).length;
          return (
            <details
              key={group}
              open={
                isFiltering
                  ? !collapsedMatches.has(group)
                  : openGroups.has(group)
              }
              className="group min-w-0 px-4 first:rounded-t-card last:rounded-b-card"
            >
              <summary
                role="button"
                tabIndex={0}
                aria-expanded={
                  isFiltering
                    ? !collapsedMatches.has(group)
                    : openGroups.has(group)
                }
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    event.currentTarget.click();
                  }
                }}
                onClick={(event) => {
                  event.preventDefault();
                  const update = isFiltering
                    ? setCollapsedMatches
                    : setOpenGroups;
                  update((previous) => {
                    const next = new Set(previous);
                    if (next.has(group)) next.delete(group);
                    else next.add(group);
                    return next;
                  });
                }}
                className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-control py-3 outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <svg
                    aria-hidden="true"
                    className="size-4 shrink-0 transition-transform group-open:rotate-180"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m6 9 6 6 6-6"
                    />
                  </svg>
                  <h3 className="min-w-0 truncate font-semibold underline-offset-4 group-hover:underline">
                    {permissionGroupLabels[group] ??
                      moduleLabels[group] ??
                      group}
                  </h3>
                </span>
                <span className="shrink-0 rounded-supporting bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
                  {selected}/{total}
                </span>
              </summary>
              <div className="divide-y divide-border pb-2">
                {filteredModules.map(({ module, items }) => (
                  <div
                    key={module}
                    role="group"
                    aria-labelledby={`role-module-${module}`}
                    className="grid min-w-0 gap-1 py-2 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-3"
                  >
                    <span
                      id={`role-module-${module}`}
                      className="py-2 text-sm font-medium"
                    >
                      {moduleLabels[module] ?? module}
                    </span>
                    <div className="flex min-w-0 flex-wrap items-start gap-x-3 gap-y-1">
                      {items.map((item) => {
                        const granted = value.includes(item.key);
                        const blocked =
                          disabled ||
                          locked.includes(item.key) ||
                          (!ceiling.includes(item.key) && !granted);
                        const constraint = locked.includes(item.key)
                          ? 'Quyền được bảo vệ'
                          : !ceiling.includes(item.key)
                            ? 'Ngoài quyền hiệu lực'
                            : undefined;
                        const labelId = `role-capability-${item.key.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
                        const keyId = `${labelId}-key`;
                        return (
                          <label
                            key={item.key}
                            className="flex min-h-11 min-w-0 max-w-full cursor-pointer items-center gap-2 rounded-control border border-transparent p-2 text-sm transition-colors hover:bg-secondary/60 has-[:disabled]:cursor-not-allowed"
                          >
                            <Checkbox
                              aria-invalid={invalid}
                              aria-labelledby={`role-module-${module} ${labelId} ${keyId}`}
                              aria-describedby={
                                [
                                  invalid
                                    ? 'role-capabilities-error'
                                    : undefined,
                                  constraint
                                    ? `${labelId}-constraint`
                                    : undefined,
                                ]
                                  .filter(Boolean)
                                  .join(' ') || undefined
                              }
                              checked={granted}
                              disabled={blocked}
                              onCheckedChange={(checked) =>
                                toggle(item, checked === true)
                              }
                            />
                            <span className="min-w-0 break-words">
                              <span id={labelId} className="block font-medium">
                                {capabilityLabel(item)}
                              </span>
                              <code
                                id={keyId}
                                className={
                                  showCodes
                                    ? 'block break-all text-xs text-muted-foreground'
                                    : 'sr-only'
                                }
                              >
                                {item.key}
                              </code>
                              {constraint && (
                                <span
                                  id={`${labelId}-constraint`}
                                  className="block text-xs text-muted-foreground"
                                >
                                  {constraint}
                                </span>
                              )}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </details>
          );
        })}
        {filteredCount === 0 && (
          <p className="rounded-card border border-border px-4 py-8 text-center text-sm text-muted-foreground">
            Không có quyền phù hợp
          </p>
        )}
      </div>
    </section>
  );
};

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Nhập tên vai trò.')
    .max(128, 'Tên vai trò tối đa 128 ký tự.'),
  version: uuidSchema.optional(),
  isActive: z.boolean(),
  capabilities: z.array(z.string()),
});
type RoleFormInput = z.infer<typeof schema>;
const RoleForm = ({
  initial,
  reload,
}: {
  initial: AccessRole | null;
  reload: () => Promise<AccessRole | undefined>;
}) => {
  const scope = useAccessScope();
  const client = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const guard = useOptionalUnsavedChanges();
  const metadata = useCapabilities();
  const editable =
    !initial?.isProtected &&
    scope.canRoles &&
    (initial
      ? scope.global
        ? initial.propertyId === null
        : initial.propertyId === scope.propertyId
      : Boolean(scope.propertyId));
  const authority = useEditorAuthority(
    initial?.id ?? 'new',
    'access.roles.manage',
    editable,
  );
  const form = useForm<RoleFormInput>({
    resolver: zodResolver(schema),
    defaultValues: initial ?? { name: '', isActive: true, capabilities: [] },
  });
  const values = form.watch();
  const [created, setCreated] = React.useState<AccessRole | null>(null);
  const feedback = useMutationFeedback(`role:${initial?.id ?? 'new'}`);
  const [confirmation, setConfirmation] = React.useState<RoleFormInput | null>(
    null,
  );
  const mutation = useMutation({
    mutationFn: async (input: RoleFormInput) => {
      const fresh = await authority.verify();
      if (!fitsCeiling(input.capabilities, fresh.capabilities))
        throw {
          kind: 'validation',
          status: 400,
          title: 'Thông tin chưa hợp lệ',
          fieldErrors: {
            capabilities: ['Không thể cấp quyền ngoài quyền hiệu lực của bạn.'],
          },
        } as ApiError;
      const own = fresh.access;
      if (
        !fresh.global &&
        initial &&
        own &&
        initial.id === own.roleId &&
        (!input.isActive ||
          !samePermissions(
            resultingPermissions(
              { ...initial, capabilities: input.capabilities },
              own.extraCapabilities,
            ),
            own.effectiveCapabilities,
          ))
      )
        throw {
          kind: 'validation',
          status: 400,
          title: 'Thông tin chưa hợp lệ',
          fieldErrors: {
            capabilities: [
              'Không thể thay đổi quyền hiệu lực của chính bạn qua vai trò này.',
            ],
          },
        } as ApiError;
      if (initial)
        return accessApi.writeRole(scope.propertyId, initial.id, {
          version: input.version!,
          isActive: input.isActive,
          capabilities: input.capabilities,
        });
      return accessApi.createRole(scope.propertyId!, {
        name: input.name,
        capabilities: input.capabilities,
      });
    },
    onSuccess: async (result) => {
      setConfirmation(null);
      client.setQueryData<AccessRole[]>(scope.key('roles'), (current) =>
        initial
          ? current?.map((role) => (role.id === result.id ? result : role))
          : [...(current ?? []), result],
      );
      changes.acceptCommitted(result);
      if (!initial) setCreated(result);
      const refreshed = await feedback.afterSave();
      if (!initial && refreshed) {
        const listSearch =
          accessListHref(location.search, scope.context.contextSearch).split(
            '?',
          )[1] ?? '';
        const go = () =>
          navigate(
            accessDetailHref(
              `/app/access/roles/${result.id}`,
              scope.context.contextSearch,
              listSearch,
            ),
            { replace: true },
          );
        if (guard) guard.approved(go);
        else go();
      }
    },
    onError: (error: ApiError) => {
      setConfirmation(null);
      feedback.fail(error);
      applyServerErrors(form, error);
    },
  });
  const changes = useAccessFormState({
    form,
    initial: created ??
      initial ?? { name: '', isActive: true, capabilities: [] },
    pending: mutation.isPending,
    revision: (value) => value.version,
    project: (value) => ({
      ...(initial ? {} : { name: value.name.trim() }),
      isActive: value.isActive,
      capabilities: [...new Set(value.capabilities)].sort(),
    }),
  });
  const reloadExplicitly = async () => {
    if (!(await authority.recheck())) return;
    const data = await reload();
    if (data) {
      changes.acceptReload(data);
      feedback.setError(null);
    }
  };
  const cancel = () => {
    const discard = () => {
      changes.acceptReload(changes.baseline);
      if (!accessRecoveryRequired(feedback.error?.kind))
        feedback.setError(null);
    };
    if (changes.changed && guard) guard.requestAction(discard);
    else discard();
  };
  const unknown = unknownCapabilities(
    initial?.capabilities ?? [],
    metadata.metadata,
  );
  const disabled =
    unknown.length > 0 ||
    Boolean(created) ||
    !editable ||
    !authority.checked ||
    mutation.isPending ||
    scope.context.isValidating ||
    changes.stale ||
    accessRecoveryRequired(feedback.error?.kind) ||
    (metadata.canCatalog && (!metadata.data || metadata.isError)) ||
    feedback.refreshFailed;
  const submit = handleSubmitWithFeedback(
    form,
    (input) => {
      if (disabled || (initial && !changes.changed)) return;
      feedback.setError(null);
      const problem =
        capabilityProblem(
          input.capabilities,
          metadata.metadata,
          !initial?.isProtected,
        ) ??
        (!fitsCeiling(
          input.capabilities,
          scope.global
            ? scope.actor?.globalCapabilities ?? []
            : scope.context.access?.effectiveCapabilities ?? [],
        )
          ? 'Không thể cấp quyền ngoài quyền hiệu lực của bạn.'
          : null) ??
        (!scope.actor?.hasGlobalPropertyAccess &&
        initial?.id === scope.context.access?.roleId &&
        (!input.isActive ||
          !samePermissions(
            resultingPermissions(
              { ...initial!, capabilities: input.capabilities },
              scope.context.access?.extraCapabilities ?? [],
            ),
            scope.context.access?.effectiveCapabilities ?? [],
          ))
          ? 'Không thể thay đổi quyền hiệu lực của chính bạn qua vai trò này.'
          : null);
      if (problem) {
        form.setError('capabilities', { type: 'validate', message: problem });
        reportInvalidForm(
          form,
          {
            capabilities: { type: 'validate', message: problem },
          },
          { inlineOnly: true },
        );
        return;
      }
      if (changes.baseline.isActive && initial && !input.isActive)
        setConfirmation(input);
      else mutation.mutate(input);
    },
    { inlineOnly: true },
  );
  const allowedMetadata = metadata.metadata.filter(
    (item) => initial?.isProtected || item.propertyEligible,
  );
  return (
    <form
      aria-label="Chỉnh sửa vai trò"
      onSubmit={(event) => {
        if (disabled || (initial && !changes.changed)) {
          event.preventDefault();
          return;
        }
        void submit(event);
      }}
      className="min-w-0 max-w-full space-y-4"
    >
      <div className="flex min-w-0 flex-wrap items-end gap-form">
        <div className="grid min-w-0 flex-1 gap-2">
          <label htmlFor="field-name" className="text-sm font-medium">
            Tên vai trò
          </label>
          <Input
            id="field-name"
            className="min-w-0 max-w-md"
            maxLength={128}
            readOnly={Boolean(initial)}
            disabled={disabled}
            {...form.register('name')}
            aria-invalid={Boolean(form.formState.errors.name)}
            aria-describedby="role-name-error"
          />
          <FieldError
            id="role-name-error"
            message={form.formState.errors.name?.message}
          />
        </div>
        <label
          htmlFor="role-active"
          className="flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-3 has-[:disabled]:cursor-not-allowed"
        >
          <span id="role-active-description" className="text-sm font-medium">
            Trạng thái
          </span>
          <Switch
            id="role-active"
            aria-label="Vai trò hoạt động"
            aria-describedby="role-active-description"
            checked={values.isActive}
            disabled={disabled || Boolean(initial?.isProtected)}
            onCheckedChange={(checked) =>
              form.setValue('isActive', checked, { shouldDirty: true })
            }
          />
        </label>
      </div>
      {metadata.isError && (
        <QueryState
          pending={false}
          error={metadata.error}
          retry={() => void metadata.refetch()}
          notificationOnly
        />
      )}
      <MutationFeedback
        error={
          (initial || created || feedback.error?.kind !== 'unexpected'
            ? feedback.error
            : null) ??
          authority.error ??
          (changes.stale
            ? {
                kind: 'concurrency-conflict',
                status: 409,
                title: 'Dữ liệu đã thay đổi',
                fieldErrors: {},
              }
            : null)
        }
        refreshFailed={feedback.refreshFailed}
        recoveryBusy={feedback.isRecovering}
        onRecover={feedback.recover}
        onReload={() => void reloadExplicitly()}
      />
      {!initial && !created && feedback.error?.kind === 'unexpected' && (
        <p
          role="region"
          aria-label="Kiểm tra kết quả tạo vai trò"
          className="rounded-card border border-warning p-3 text-sm"
        >
          Chưa xác định kết quả tạo vai trò. Quay lại danh sách để kiểm tra
          trước khi bắt đầu yêu cầu mới.
        </p>
      )}
      {created && !feedback.refreshFailed && (
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            const listSearch =
              accessListHref(
                location.search,
                scope.context.contextSearch,
              ).split('?')[1] ?? '';
            navigate(
              accessDetailHref(
                `/app/access/roles/${created.id}`,
                scope.context.contextSearch,
                listSearch,
              ),
              { replace: true },
            );
          }}
        >
          Mở vai trò đã tạo
        </Button>
      )}
      <UnknownPermissions keys={unknown} />
      {!editable && !initial?.isProtected && (
        <p className="text-sm">
          Vai trò này chỉ được xem trong phạm vi hiện tại. Vai trò dùng chung
          được sửa tại phạm vi toàn hệ thống.
        </p>
      )}
      {initial?.isProtected && (
        <p className="text-sm text-muted-foreground">
          Vai trò Owner được bảo vệ chỉ được xem. Quyền bị gỡ khỏi mọi Owner
          hiện chưa có API khôi phục an toàn.
        </p>
      )}
      <div
        id="field-capabilities"
        tabIndex={-1}
        role="group"
        aria-label="Quyền của vai trò"
        aria-describedby="role-capabilities-error"
      >
        <RolePermissionMatrix
          invalid={Boolean(form.formState.errors.capabilities)}
          metadata={allowedMetadata}
          value={values.capabilities}
          ceiling={
            scope.global
              ? scope.actor?.globalCapabilities ?? []
              : scope.context.access?.effectiveCapabilities ?? []
          }
          locked={initial?.isProtected ? protectedCapabilities : []}
          disabled={disabled}
          onChange={(keys) =>
            form.setValue('capabilities', keys, { shouldDirty: true })
          }
        />
      </div>
      <FieldError
        id="role-capabilities-error"
        message={form.formState.errors.capabilities?.message}
      />
      {initial && changes.changed && (
        <section
          aria-label="Ảnh hưởng thay đổi vai trò"
          className="space-y-2 rounded-card border p-3 text-sm"
        >
          <h2 className="font-medium">Ảnh hưởng thay đổi</h2>
          <p>
            {initial.propertyId
              ? 'Áp dụng cho thành viên dùng vai trò tại khu trọ này.'
              : 'Áp dụng cho người dùng vai trò dùng chung trên các khu trọ.'}
          </p>
          <p>
            Thêm:{' '}
            {values.capabilities
              .filter((key) => !changes.baseline.capabilities.includes(key))
              .join(', ') || 'Không có'}
          </p>
          <p>
            Gỡ:{' '}
            {changes.baseline.capabilities
              .filter((key) => !values.capabilities.includes(key))
              .join(', ') || 'Không có'}
          </p>
          {values.isActive !== changes.baseline.isActive && (
            <p>
              {values.isActive
                ? 'Kích hoạt lại định nghĩa vai trò; không khôi phục thành viên hoặc quyền bổ sung đã gỡ.'
                : 'Ngưng hoạt động sẽ gỡ thành viên và quyền bổ sung liên quan.'}
            </p>
          )}
          <p>
            Số người bị ảnh hưởng và điều kiện giữ quyền đọc được kiểm tra khi
            lưu; API chưa cung cấp bản xem trước.
          </p>
        </section>
      )}
      {!initial?.isProtected && (
        <FormActionBar
          placement="sticky"
          pending={mutation.isPending}
          unchanged={Boolean(initial && !changes.changed)}
          submitLabel={initial ? 'Lưu thay đổi' : 'Tạo vai trò'}
          disabledReason={
            disabled
              ? 'Vai trò chỉ được xem hoặc cần khôi phục quyền và dữ liệu trước khi lưu.'
              : undefined
          }
          onCancel={cancel}
        />
      )}
      <ConfirmChange
        open={Boolean(confirmation)}
        busy={mutation.isPending}
        title={`Ngưng hoạt động vai trò ${changes.baseline.name}?`}
        description="Ngưng hoạt động sẽ gỡ các thành viên đang dùng vai trò này cùng toàn bộ quyền bổ sung liên quan. Kích hoạt lại vai trò không khôi phục các phân quyền đã gỡ."
        onCancel={() => setConfirmation(null)}
        onConfirm={() => {
          if (confirmation && !disabled) mutation.mutate(confirmation);
        }}
      />
    </form>
  );
};
export const RoleEditor = () => {
  const { roleId = '' } = useParams();
  const scope = useAccessScope();
  const create = roleId === 'new';
  const allowed = create
    ? Boolean(scope.propertyId && scope.canRoles)
    : uuidSchema.safeParse(roleId).success &&
      (scope.global ? scope.canRoles : scope.canRoles || scope.canUsers);
  const query = useQuery({
    queryKey: scope.key('roles'),
    queryFn: ({ signal }) => accessApi.roles(scope.propertyId, signal),
    enabled: scope.ready && allowed && !create,
  });
  const role =
    allowed &&
    ![403, 404].includes((query.error as ApiError | null)?.status ?? 0)
      ? query.data?.find((item) => item.id === roleId)
      : undefined;
  return (
    <AccessPage
      title={create ? 'Tạo vai trò' : role?.name ?? 'Thông tin vai trò'}
      back
      showScope={false}
    >
      {!allowed ? (
        <>
          <ForbiddenState />
        </>
      ) : create ? (
        <RoleForm
          key={`${scope.propertyId}:new`}
          initial={null}
          reload={async () => undefined}
        />
      ) : query.data &&
        ![403, 404].includes((query.error as ApiError | null)?.status ?? 0) ? (
        role ? (
          <RoleForm
            key={`${scope.propertyId}:${roleId}`}
            initial={role}
            reload={async () =>
              (await refetchQueryData(query.refetch))?.find(
                (item) => item.id === roleId,
              )
            }
          />
        ) : (
          <MissingRecord />
        )
      ) : (
        <QueryState
          pending={query.isPending}
          error={query.error}
          retry={() => void query.refetch()}
          notificationOnly
        />
      )}
    </AccessPage>
  );
};
