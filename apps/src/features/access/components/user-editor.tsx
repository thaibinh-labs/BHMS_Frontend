import { zodResolver } from '@hookform/resolvers/zod';
import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import * as React from 'react';
import { useFieldArray, useForm, type UseFormReturn } from 'react-hook-form';
import { useParams } from 'react-router';
import { z } from 'zod';

import { FormActionBar } from '@/components/layouts';
import { ForbiddenState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  assignmentSchema,
  uuidSchema,
  type UserAccess,
  type UserAccessWrite,
  type Capability,
} from '@/lib/api-contracts';
import type { ApiError } from '@/lib/api-error';
import { useRHFFormChanges } from '@/lib/form-changes';
import {
  handleSubmitWithFeedback,
  reportInvalidForm,
} from '@/lib/form-feedback';
import { actorQueryKey } from '@/lib/property-context';
import { refetchQueryData } from '@/lib/react-query';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import { accessApi } from '../api/access';
import {
  capabilityProblem,
  unknownCapabilities,
  canAssignRole,
  membershipProblem,
  resultingPermissions,
} from '../lib/access-policy';

import {
  UnknownPermissions,
  ConfirmChange,
  MutationFeedback,
  PermissionPicker,
  PermissionPreview,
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
import { PropertyPicker } from './property-picker';

const schema = z
  .object({
    accessVersion: uuidSchema,
    isGlobalOwner: z.boolean(),
    assignments: z.array(
      z.object({
        propertyId: z.string(),
        roleId: z.string(),
        extraCapabilities: z.array(z.string()),
      }),
    ),
  })
  .superRefine((value, context) => {
    if (value.isGlobalOwner) return;
    value.assignments.forEach((assignment, index) => {
      const result = assignmentSchema.safeParse(assignment);
      if (!result.success)
        result.error.issues.forEach((issue) =>
          context.addIssue({
            ...issue,
            path: ['assignments', index, ...issue.path],
          }),
        );
    });
    if (
      new Set(value.assignments.map((item) => item.propertyId)).size !==
      value.assignments.length
    )
      context.addIssue({
        code: 'custom',
        path: ['assignments'],
        message: 'Mỗi khu trọ chỉ được phân quyền một lần.',
      });
  });
const AssignmentEditor = ({
  form,
  index,
  disabled,
  metadata,
  onRemove,
}: {
  form: UseFormReturn<UserAccessWrite>;
  index: number;
  disabled: boolean;
  metadata: Capability[];
  onRemove: () => void;
}) => {
  const { actor } = useAccessScope();
  const assignment = form.watch(`assignments.${index}`);
  const roles = useQuery({
    queryKey: actorQueryKey(actor, 'access', assignment.propertyId, 'roles'),
    queryFn: ({ signal }) => accessApi.roles(assignment.propertyId, signal),
    enabled: uuidSchema.safeParse(assignment.propertyId).success,
  });
  const role = roles.data?.find((item) => item.id === assignment.roleId);
  const setRole = (roleId: string) =>
    form.setValue(`assignments.${index}.roleId`, roleId, {
      shouldDirty: true,
      shouldValidate: true,
    });
  const fieldError = form.formState.errors.assignments?.[index];
  return (
    <fieldset
      disabled={disabled}
      className="min-w-0 space-y-3 rounded-card border p-4"
    >
      <legend className="px-1 text-sm font-medium">Khu trọ {index + 1}</legend>
      <label
        htmlFor={`field-assignments.${index}.propertyId`}
        className="block text-sm"
      >
        Khu trọ
      </label>
      <PropertyPicker
        id={`field-assignments.${index}.propertyId`}
        disabled={disabled}
        invalid={Boolean(fieldError?.propertyId)}
        describedBy={`assignment-property-error-${index}`}
        value={assignment.propertyId}
        onChange={(propertyId) => {
          form.setValue(
            `assignments.${index}`,
            { propertyId, roleId: '', extraCapabilities: [] },
            { shouldDirty: true },
          );
        }}
      />
      <FieldError
        id={`assignment-property-error-${index}`}
        message={fieldError?.propertyId?.message}
      />
      <label
        htmlFor={`field-assignments.${index}.roleId`}
        className="block text-sm"
      >
        Vai trò
      </label>
      <select
        id={`field-assignments.${index}.roleId`}
        disabled={disabled || !roles.data}
        className="min-h-11 w-full min-w-0 max-w-xl rounded-control border border-input bg-input-surface px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        value={assignment.roleId}
        onChange={(event) => setRole(event.target.value)}
        aria-describedby={`assignment-role-error-${index}`}
        aria-invalid={Boolean(fieldError?.roleId)}
      >
        <option value="">Chọn vai trò</option>
        {roles.data
          ?.filter(
            (item) =>
              canAssignRole(item, assignment.propertyId) ||
              item.id === assignment.roleId,
          )
          .map((item) => (
            <option
              key={item.id}
              value={item.id}
              disabled={!canAssignRole(item, assignment.propertyId)}
            >
              {item.name}
            </option>
          ))}
      </select>
      {roles.isError && (
        <p role="alert">
          Không thể tải vai trò.{' '}
          <Button
            type="button"
            variant="outline"
            onClick={() => void roles.refetch()}
          >
            Thử lại
          </Button>
        </p>
      )}
      <FieldError
        id={`assignment-role-error-${index}`}
        message={fieldError?.roleId?.message}
      />
      <h3 className="text-sm font-medium">Quyền bổ sung</h3>
      <div
        id={`field-assignments.${index}.extraCapabilities`}
        tabIndex={-1}
        role="group"
        aria-label="Quyền bổ sung"
        aria-describedby={`assignment-grants-error-${index}`}
      >
        <PermissionPicker
          invalid={Boolean(fieldError?.extraCapabilities)}
          describedBy={`assignment-grants-error-${index}`}
          metadata={metadata.filter((item) => item.propertyEligible)}
          value={assignment.extraCapabilities}
          baseline={role?.capabilities}
          ceiling={metadata
            .filter((item) => item.propertyEligible)
            .map((item) => item.key)}
          disabled={disabled || !role}
          onChange={(keys) =>
            form.setValue(`assignments.${index}.extraCapabilities`, keys, {
              shouldDirty: true,
            })
          }
        />
      </div>
      <FieldError
        id={`assignment-grants-error-${index}`}
        message={fieldError?.extraCapabilities?.message}
      />
      <PermissionPreview
        keys={resultingPermissions(role, assignment.extraCapabilities)}
        inherited={role?.capabilities}
        additional={assignment.extraCapabilities}
      />
      <Button
        type="button"
        variant="destructive"
        disabled={disabled}
        onClick={onRemove}
      >
        Gỡ phân quyền khu trọ {index + 1}
      </Button>
    </fieldset>
  );
};
type PanelProps = {
  active?: boolean;
  targetRevision?: string;
  siblingBusy?: boolean;
  embedded?: boolean;
  onBusyChange?: (busy: boolean) => void;
  onCommitted?: (next: UserAccess) => void;
};
export const projectUserAccess = (value: UserAccessWrite) => ({
  isGlobalOwner: value.isGlobalOwner,
  assignments: value.isGlobalOwner
    ? []
    : value.assignments
        .map((item) => ({
          propertyId: item.propertyId,
          roleId: item.roleId,
          extraCapabilities: [...new Set(item.extraCapabilities)].sort(),
        }))
        .sort((a, b) => a.propertyId.localeCompare(b.propertyId)),
});
const UserForm = ({
  initial,
  reload,
  active = true,
  targetRevision,
  siblingBusy = false,
  onBusyChange,
  onCommitted,
}: PanelProps & {
  initial: UserAccess;
  reload: () => Promise<UserAccess | undefined>;
}) => {
  const scope = useAccessScope();
  const client = useQueryClient();
  const metadata = useCapabilities();
  const authority = useEditorAuthority(initial.userId, 'access.users.manage');
  const form = useForm<UserAccessWrite>({
    resolver: zodResolver(schema),
    defaultValues: initial,
  });
  const [baseline, setBaseline] = React.useState(initial);
  const changes = useRHFFormChanges(form, projectUserAccess);
  const guard = useOptionalUnsavedChanges();
  const stale =
    initial.accessVersion !== baseline.accessVersion ||
    Boolean(targetRevision && targetRevision !== baseline.accessVersion);
  const rows = useFieldArray({ control: form.control, name: 'assignments' });
  const values = form.watch();
  const assignmentRoles = useQueries({
    queries: values.assignments.map((assignment) => ({
      queryKey: actorQueryKey(
        scope.actor,
        'access',
        assignment.propertyId,
        'roles',
      ),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        accessApi.roles(assignment.propertyId, signal),
      enabled:
        !values.isGlobalOwner &&
        uuidSchema.safeParse(assignment.propertyId).success,
    })),
  });
  const unknown = unknownCapabilities(
    values.assignments.flatMap((assignment, index) => [
      ...assignment.extraCapabilities,
      ...(assignmentRoles[index]?.data?.find(
        (role) => role.id === assignment.roleId,
      )?.capabilities ?? []),
    ]),
    metadata.metadata,
  );
  const feedback = useMutationFeedback(`user:${initial.userId}`);
  const [confirmation, setConfirmation] = React.useState<(() => void) | null>(
    null,
  );
  const self = scope.actor?.id === initial.userId;
  const mutation = useMutation({
    mutationFn: async (input: UserAccessWrite) => {
      await authority.verify();
      // Validate every assignment, including untouched rows, using its own Property roles.
      for (const assignment of input.assignments) {
        const roles = await accessApi.roles(assignment.propertyId);
        const role = roles.find((item) => item.id === assignment.roleId);
        const problem = membershipProblem(
          role,
          assignment.extraCapabilities,
          [],
          true,
        );
        if (problem)
          throw {
            kind: 'validation',
            status: 400,
            title: 'Thông tin chưa hợp lệ',
            fieldErrors: { assignments: [problem] },
          } as ApiError;
      }
      return accessApi.writeUser(initial.userId, input);
    },
    onSuccess: async (result) => {
      setConfirmation(null);
      client.setQueryData(scope.key('user', initial.userId), result);
      form.reset(result);
      setBaseline(result);
      changes.acceptCommitted(result);
      onCommitted?.(result);
      await feedback.afterSave();
    },
    onError: (error: ApiError) => {
      setConfirmation(null);
      feedback.fail(error);
      applyServerErrors(form, {
        ...error,
        fieldErrors: Object.fromEntries(
          Object.entries(error.fieldErrors).map(([key, messages]) =>
            ['propertyId', 'roleId', 'extraCapabilities'].includes(
              key.charAt(0).toLowerCase() + key.slice(1),
            )
              ? ['assignments', messages]
              : [key, messages],
          ),
        ),
      });
    },
  });
  React.useEffect(() => {
    onBusyChange?.(
      mutation.isPending || feedback.refreshFailed || feedback.isRecovering,
    );
    return () => onBusyChange?.(false);
  }, [
    mutation.isPending,
    feedback.refreshFailed,
    feedback.isRecovering,
    onBusyChange,
  ]);
  React.useEffect(() => {
    if (
      initial.accessVersion !== baseline.accessVersion &&
      !changes.changed &&
      !mutation.isPending
    ) {
      form.reset(initial);
      setBaseline(initial);
      changes.acceptReload(initial);
    }
    // Keep a dirty sibling's baseline until explicit recovery; only pristine data follows reads.
  }, [
    initial,
    baseline.accessVersion,
    changes.changed,
    mutation.isPending,
    form,
    changes,
  ]);
  useDirtyForm(changes.changed, mutation.isPending);
  const acceptReload = async () => {
    if (!(await authority.recheck())) return;
    const data = await reload();
    if (data) {
      form.reset(data);
      setBaseline(data);
      changes.acceptReload(data);
      feedback.setError(null);
    }
  };
  const cancel = () => {
    const discard = () => {
      form.reset(baseline);
      changes.acceptReload(baseline);
      // Discarding input cannot make a conflicted or uncertain revision current.
      if (
        !['concurrency-conflict', 'unexpected', 'forbidden'].includes(
          feedback.error?.kind ?? '',
        )
      )
        feedback.setError(null);
    };
    if (changes.changed && guard) guard.requestAction(discard);
    else discard();
  };
  const disabled =
    unknown.length > 0 ||
    !active ||
    stale ||
    siblingBusy ||
    self ||
    !scope.global ||
    !scope.canUsers ||
    !authority.checked ||
    mutation.isPending ||
    scope.context.isValidating ||
    (metadata.canCatalog && (!metadata.data || metadata.isError)) ||
    ['forbidden', 'concurrency-conflict', 'unexpected'].includes(
      feedback.error?.kind ?? '',
    ) ||
    feedback.refreshFailed;
  const submit = handleSubmitWithFeedback(
    form,
    (input) => {
      if (disabled || !changes.changed) return;
      feedback.setError(null);
      if (!input.isGlobalOwner) {
        for (const [index, assignment] of input.assignments.entries()) {
          const role = assignmentRoles[index]?.data?.find(
            (item) => item.id === assignment.roleId,
          );
          const problem =
            capabilityProblem(
              assignment.extraCapabilities,
              metadata.metadata,
            ) ??
            (role && !canAssignRole(role, assignment.propertyId)
              ? 'Chọn vai trò hợp lệ trong khu trọ.'
              : membershipProblem(
                  role,
                  assignment.extraCapabilities,
                  [],
                  true,
                ));
          if (problem) {
            const field = `assignments.${index}.roleId` as const;
            form.setError(field, { type: 'validate', message: problem });
            reportInvalidForm(
              form,
              {
                assignments: {
                  [index]: { roleId: { type: 'validate', message: problem } },
                },
              },
              { inlineOnly: true },
            );
            return;
          }
        }
      }
      const payload: UserAccessWrite = {
        accessVersion: input.accessVersion,
        isGlobalOwner: input.isGlobalOwner,
        assignments: input.isGlobalOwner
          ? []
          : input.assignments.map((item) => ({
              ...item,
              extraCapabilities: [...item.extraCapabilities],
            })),
      };
      const save = () => mutation.mutate(payload);
      if (
        payload.isGlobalOwner !== baseline.isGlobalOwner ||
        baseline.assignments.some(
          (item) =>
            !payload.assignments.some(
              (next) => next.propertyId === item.propertyId,
            ),
        )
      )
        setConfirmation(() => save);
      else save();
    },
    { inlineOnly: true },
  );
  return (
    <form
      aria-label="Chỉnh sửa phân quyền"
      onSubmit={(event) => {
        if (disabled || !changes.changed) {
          event.preventDefault();
          return;
        }
        void submit(event);
      }}
      className="space-y-4"
    >
      {metadata.isError && (
        <QueryState
          pending={false}
          error={metadata.error}
          retry={() => void metadata.refetch()}
        />
      )}
      <MutationFeedback
        error={feedback.error ?? authority.error}
        refreshFailed={feedback.refreshFailed}
        recoveryBusy={feedback.isRecovering}
        onRecover={feedback.recover}
        onReload={() => void acceptReload()}
      />
      {stale && (
        <div
          role="region"
          aria-label="Phân quyền cần tải lại"
          className="space-y-3 rounded-card border border-warning p-3 text-sm"
        >
          <p>
            Tài khoản đã thay đổi. Bản nháp phân quyền vẫn được giữ; tải lại
            trước khi lưu.
          </p>
          <Button
            type="button"
            variant="outline"
            disabled={mutation.isPending}
            onClick={() => {
              if (changes.changed && guard)
                guard.requestAction(() => void acceptReload());
              else void acceptReload();
            }}
          >
            Tải lại phân quyền
          </Button>
        </div>
      )}
      <UnknownPermissions keys={unknown} />
      {self && (
        <p className="text-sm">Bạn không thể thay đổi quyền của chính mình.</p>
      )}
      <label
        htmlFor="field-isGlobalOwner"
        className="flex min-h-11 items-center gap-2 text-sm"
      >
        <Checkbox
          id="field-isGlobalOwner"
          disabled={disabled}
          checked={values.isGlobalOwner}
          aria-label="Owner toàn hệ thống"
          aria-invalid={Boolean(form.formState.errors.isGlobalOwner)}
          aria-describedby="owner-error"
          onCheckedChange={(checked) => {
            form.setValue('isGlobalOwner', checked === true, {
              shouldDirty: true,
            });
            if (checked === true) rows.replace([]);
          }}
        />
        Owner toàn hệ thống
      </label>
      <FieldError
        id="owner-error"
        message={form.formState.errors.isGlobalOwner?.message}
      />
      {values.isGlobalOwner ? (
        <p className="text-sm text-muted-foreground">
          Owner có phạm vi toàn hệ thống. Phân quyền vận hành theo khu trọ sẽ
          được gỡ khi lưu.
        </p>
      ) : (
        <div
          id="field-assignments"
          tabIndex={-1}
          className="space-y-4"
          role="group"
          aria-label="Phân quyền khu trọ"
          aria-describedby="assignments-error"
        >
          {rows.fields.map((field, index) => (
            <AssignmentEditor
              key={field.id}
              form={form}
              index={index}
              disabled={disabled}
              metadata={metadata.metadata}
              onRemove={() =>
                setConfirmation(() => () => {
                  rows.remove(index);
                  setConfirmation(null);
                })
              }
            />
          ))}
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            onClick={() =>
              rows.append({ propertyId: '', roleId: '', extraCapabilities: [] })
            }
          >
            Thêm khu trọ
          </Button>
          <FieldError
            id="assignments-error"
            message={form.formState.errors.assignments?.message}
          />
        </div>
      )}
      {changes.changed && (
        <section
          aria-label="Ảnh hưởng thay đổi phân quyền"
          className="space-y-2 rounded-card border p-3 text-sm"
        >
          <h2 className="font-medium">Ảnh hưởng thay đổi</h2>
          {values.isGlobalOwner !== baseline.isGlobalOwner && (
            <p>
              {values.isGlobalOwner
                ? 'Chuyển thành Owner toàn hệ thống và gỡ phân quyền vận hành.'
                : 'Gỡ trạng thái Owner; áp dụng các phân quyền khu trọ bên dưới.'}
            </p>
          )}
          <ul className="space-y-2">
            {baseline.assignments
              .filter(
                (item) =>
                  !values.assignments.some(
                    (next) => next.propertyId === item.propertyId,
                  ),
              )
              .map((item) => (
                <li key={item.propertyId} className="break-all">
                  Gỡ khu trọ: {item.propertyId}
                </li>
              ))}
            {values.assignments.map((item) => {
              const before = baseline.assignments.find(
                (next) => next.propertyId === item.propertyId,
              );
              if (
                before &&
                JSON.stringify(
                  projectUserAccess({ ...values, assignments: [before] }),
                ) ===
                  JSON.stringify(
                    projectUserAccess({ ...values, assignments: [item] }),
                  )
              )
                return null;
              return (
                <li key={item.propertyId} className="break-all">
                  {before ? 'Cập nhật' : 'Thêm'} khu trọ:{' '}
                  {item.propertyId || 'Chưa chọn'}. Vai trò:{' '}
                  {item.roleId || 'Chưa chọn'}. Thêm quyền:{' '}
                  {item.extraCapabilities
                    .filter((key) => !before?.extraCapabilities.includes(key))
                    .join(', ') || 'Không có'}
                  . Gỡ quyền:{' '}
                  {before?.extraCapabilities
                    .filter((key) => !item.extraCapabilities.includes(key))
                    .join(', ') || 'Không có'}
                  .
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {active && (
        <FormActionBar
          placement="sticky"
          pending={mutation.isPending}
          unchanged={!changes.changed}
          disabledReason={
            disabled || (metadata.canCatalog && !metadata.data)
              ? self
                ? 'Bạn không thể thay đổi quyền của chính mình.'
                : 'Cần hoàn tất thao tác hoặc khôi phục dữ liệu trước khi lưu.'
              : undefined
          }
          onCancel={cancel}
        />
      )}
      <ConfirmChange
        open={active && Boolean(confirmation)}
        busy={mutation.isPending}
        title="Xác nhận thay đổi quyền truy cập?"
        onCancel={() => setConfirmation(null)}
        onConfirm={() => {
          if (!disabled) confirmation?.();
        }}
      />
    </form>
  );
};
/** Reusable feature-owned panel; account composition cannot widen global Access authority. */
export const UserAccessPanel = ({
  userId,
  ...props
}: PanelProps & { userId: string }) => {
  const scope = useAccessScope();
  const enabled =
    scope.ready &&
    scope.global &&
    scope.canUsers &&
    uuidSchema.safeParse(userId).success;
  const query = useQuery({
    queryKey: scope.key('user', userId),
    queryFn: ({ signal }) => accessApi.user(userId, signal),
    enabled,
  });
  const denied = [403, 404].includes(
    (query.error as ApiError | null)?.status ?? 0,
  );
  return !enabled ? (
    <>
      <ForbiddenState />
    </>
  ) : query.data && !denied ? (
    <UserForm
      key={userId}
      initial={query.data}
      reload={() => refetchQueryData(query.refetch)}
      {...props}
    />
  ) : (
    <>
      <QueryState
        pending={query.isPending}
        error={query.error}
        retry={() => void query.refetch()}
      />
    </>
  );
};
export const UserEditor = () => {
  const { userId = '' } = useParams();
  return (
    <AccessPage title="Quyền người dùng" back>
      <UserAccessPanel userId={userId} />
    </AccessPage>
  );
};
