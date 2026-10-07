import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router';
import { z } from 'zod';

import { ForbiddenState } from '@/components/states';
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
import { handleSubmitWithFeedback } from '@/lib/form-feedback';
import { refetchQueryData } from '@/lib/react-query';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import { accessApi } from '../api/access';
import {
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
  AccessFrame,
  BackToAccess,
  ConfirmChange,
  MissingRecord,
  MutationFeedback,
  QueryState,
  useAccessScope,
  useCapabilities,
  useMutationFeedback,
} from './access-common';
import {
  applyServerErrors,
  EditorActions,
  useEditorAuthority,
  ValidationSummary,
} from './editor-form';

const RolePermissionMatrix = ({
  metadata,
  value,
  ceiling,
  locked = [],
  disabled = false,
  onChange,
}: {
  metadata: readonly Capability[];
  value: readonly string[];
  ceiling: readonly string[];
  locked?: readonly string[];
  disabled?: boolean;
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
        <span className="text-sm text-muted-foreground" aria-live="polite">
          {filteredCount} quyền
        </span>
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
              open={openGroups.has(group)}
              onToggle={(event) => {
                const next = new Set(openGroups);
                if (event.currentTarget.open) next.add(group);
                else next.delete(group);
                setOpenGroups(next);
              }}
              className="group min-w-0 px-4 first:rounded-t-card last:rounded-b-card"
            >
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-control py-3 outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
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
              <div className="space-y-4 pb-4 pt-2">
                {filteredModules.map(({ module, items }) => (
                  <fieldset key={module} className="min-w-0 border-0 p-0">
                    <legend className="mb-2 text-sm font-medium">
                      {moduleLabels[module] ?? module}
                    </legend>
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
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
                            className="flex min-w-0 items-start gap-2 rounded-control border border-transparent p-2 text-sm transition-colors hover:bg-secondary/60"
                          >
                            <Checkbox
                              aria-labelledby={`${labelId} ${keyId}`}
                              aria-describedby={
                                constraint ? `${labelId}-constraint` : undefined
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
                                className="block break-all text-xs text-muted-foreground"
                              >
                                {item.key}
                              </code>
                              <span className="mt-1 block text-xs text-muted-foreground">
                                {granted ? 'Đã cấp' : 'Chưa cấp'}
                              </span>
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
                  </fieldset>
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
  const navigate = useNavigate();
  const guard = useOptionalUnsavedChanges();
  const metadata = useCapabilities();
  const editable =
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
      const own = scope.context.access;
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
      form.reset(result);
      await feedback.afterSave();
      if (!initial) {
        const go = () =>
          navigate(
            `/app/access/roles/${result.id}${scope.context.contextSearch}`,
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
  useDirtyForm(form.formState.isDirty, mutation.isPending);
  const disabled =
    !editable ||
    !authority.checked ||
    mutation.isPending ||
    scope.context.isValidating ||
    feedback.error?.kind === 'forbidden' ||
    feedback.refreshFailed;
  const submit = handleSubmitWithFeedback(form, (input) => {
    if (disabled) return;
    feedback.setError(null);
    if (initial?.isActive && !input.isActive) setConfirmation(input);
    else mutation.mutate(input);
  });
  const allowedMetadata = metadata.metadata.filter(
    (item) => initial?.isProtected || item.propertyEligible,
  );
  return (
    <form
      onSubmit={submit}
      className="min-w-0 max-w-full space-y-4 overflow-x-hidden"
    >
      {metadata.isError && (
        <QueryState
          pending={false}
          error={metadata.error}
          retry={() => void metadata.refetch()}
          notificationOnly
        />
      )}
      <MutationFeedback
        error={feedback.error ?? authority.error}
        refreshFailed={feedback.refreshFailed}
        recoveryBusy={feedback.isRecovering}
        onRecover={feedback.recover}
        onReload={() =>
          void reload().then((data) => {
            if (data) {
              form.reset(data);
              feedback.setError(null);
            }
          })
        }
      />
      <ValidationSummary
        errors={form.formState.errors}
        showInlineError={false}
      />
      {!editable && (
        <p className="text-sm">
          Vai trò này chỉ được xem trong phạm vi hiện tại. Vai trò dùng chung
          được sửa tại phạm vi toàn hệ thống.
        </p>
      )}
      <div className="grid min-w-0 items-end gap-3 lg:grid-cols-[28rem_13rem]">
        <div className="min-w-0 space-y-2 lg:w-[28rem]">
          <label htmlFor="field-name" className="text-sm font-medium">
            Tên vai trò
          </label>
          <Input
            id="field-name"
            maxLength={128}
            readOnly={Boolean(initial)}
            disabled={disabled}
            {...form.register('name')}
            aria-invalid={Boolean(form.formState.errors.name)}
          />
        </div>
        <div className="flex min-h-11 items-center gap-4 px-4 py-2 lg:w-52">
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
        </div>
      </div>
      {initial?.isProtected && (
        <p className="text-sm text-muted-foreground">
          Owner phải hoạt động và giữ hai quyền quản trị được bảo vệ.
        </p>
      )}
      <div id="field-capabilities" tabIndex={-1}>
        <RolePermissionMatrix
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
      <EditorActions
        disabled={disabled || (metadata.canCatalog && !metadata.data)}
        busy={mutation.isPending}
        primaryLabel={initial ? undefined : 'Tạo vai trò'}
      />
      <ConfirmChange
        open={Boolean(confirmation)}
        busy={mutation.isPending}
        title="Ngưng hoạt động vai trò?"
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
  const role = query.data?.find((item) => item.id === roleId);
  return (
    <AccessFrame>
      {!allowed ? (
        <>
          <ForbiddenState />
          <BackToAccess />
        </>
      ) : create ? (
        <RoleForm
          key={`${scope.propertyId}:new`}
          initial={null}
          reload={async () => undefined}
        />
      ) : query.data ? (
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
    </AccessFrame>
  );
};
