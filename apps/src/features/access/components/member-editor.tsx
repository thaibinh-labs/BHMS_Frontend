import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UserMinus } from 'lucide-react';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate, useParams } from 'react-router';
import { z } from 'zod';

import { FormActionBar } from '@/components/layouts';
import { QueryState, ForbiddenState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/form/field-error';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SELECT_EMPTY_VALUE,
} from '@/components/ui/select';
import { uuidSchema } from '@/lib/api-contracts';
import type { ApiError } from '@/lib/api-error';
import {
  handleSubmitWithFeedback,
  reportInvalidForm,
} from '@/lib/form-feedback';
import { accessMemberQuery } from '@/lib/query-keys';
import { refetchQueryData } from '@/lib/react-query';
import { useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import { accessApi } from '../api/access';
import type {
  AccessRole,
  MemberAccessWrite,
  PropertyAccess,
} from '../api/access-contracts';
import { useAccessScope } from '../hooks/use-access-scope';
import { useCapabilities } from '../hooks/use-capabilities';
import { useEditorAuthority } from '../hooks/use-editor-authority';
import { useMutationFeedback } from '../hooks/use-mutation-feedback';
import { applyServerErrors } from '../lib/access-form-errors';
import {
  accessRecoveryRequired,
  projectMemberAccess,
  useAccessFormState,
} from '../lib/access-form-state';
import { accessListHref } from '../lib/access-navigation';
import {
  capabilityProblem,
  unknownCapabilities,
  canAssignRole,
  membershipProblem,
  resultingPermissions,
} from '../lib/access-policy';

import {
  UnknownPermissions,
  PermissionPicker,
  PermissionPreview,
  MutationFeedback,
  ConfirmChange,
} from './access-common';
import { AccessPage } from './access-page';

const schema = z.object({
  accessVersion: uuidSchema,
  roleId: uuidSchema.nullable(),
  extraCapabilities: z.array(z.string()),
});
const MemberForm = ({
  initial,
  roles,
  userId,
  reload,
}: {
  initial: PropertyAccess;
  roles: AccessRole[];
  userId: string;
  reload: () => Promise<PropertyAccess | undefined>;
}) => {
  const scope = useAccessScope();
  const client = useQueryClient();
  const guard = useOptionalUnsavedChanges();
  const navigate = useNavigate();
  const location = useLocation();
  const removed = React.useRef(false);
  const metadata = useCapabilities();
  const authority = useEditorAuthority(userId, 'access.users.manage');
  const form = useForm<MemberAccessWrite>({
    resolver: zodResolver(schema),
    defaultValues: {
      accessVersion: initial.accessVersion,
      roleId: initial.roleId,
      extraCapabilities: initial.extraCapabilities,
    },
  });
  const feedback = useMutationFeedback(
    `member:${userId}`,
    // A committed removal has no member document to refetch. Authority still revalidates.
    (key) => removed.current && accessMemberQuery(key, userId),
  );
  const [confirmation, setConfirmation] =
    React.useState<MemberAccessWrite | null>(null);
  const values = form.watch();
  const role = roles.find((candidate) => candidate.id === values.roleId);
  const unknown = unknownCapabilities(
    [
      ...initial.roleCapabilities,
      ...initial.extraCapabilities,
      ...(role?.capabilities ?? []),
    ],
    metadata.metadata,
  );
  const self = scope.actor?.id === userId;
  const editable =
    scope.canUsers && !self && !initial.hasGlobalAccess && authority.checked;
  const mutation = useMutation({
    mutationFn: async (input: MemberAccessWrite) => {
      const fresh = await authority.verify();
      if (input.roleId) {
        const problem = membershipProblem(
          roles.find((candidate) => candidate.id === input.roleId),
          input.extraCapabilities,
          fresh.capabilities,
          fresh.global,
        );
        if (problem)
          throw {
            kind: 'validation',
            status: 400,
            title: 'Thông tin chưa hợp lệ',
            fieldErrors: { roleId: [problem] },
          } as ApiError;
      }
      return accessApi.writeMember(scope.propertyId!, userId, input);
    },
    onSuccess: async (result) => {
      setConfirmation(null);
      removed.current = result.roleId === null;
      client.setQueryData(scope.keys.member(userId), result);
      changes.acceptCommitted(result);
      if (removed.current)
        await client.invalidateQueries({
          queryKey: scope.keys.member(userId),
          exact: true,
          refetchType: 'none',
        });
      const refreshed = await feedback.afterSave();
      if (removed.current && refreshed) {
        const go = () =>
          navigate(
            accessListHref(location.search, scope.context.contextSearch),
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
    initial,
    pending: mutation.isPending,
    revision: (value) => value.accessVersion,
    project: projectMemberAccess,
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
  const disabled =
    unknown.length > 0 ||
    removed.current ||
    !editable ||
    mutation.isPending ||
    scope.context.isValidating ||
    changes.stale ||
    accessRecoveryRequired(feedback.error?.kind) ||
    (metadata.canCatalog && (!metadata.data || metadata.isError)) ||
    feedback.refreshFailed;
  const submit = handleSubmitWithFeedback(
    form,
    (input) => {
      if (disabled || !changes.changed) return;
      feedback.setError(null);
      if (input.roleId === null) {
        form.setError('roleId', {
          message: 'Chọn vai trò đang hoạt động trong khu trọ.',
        });
        reportInvalidForm(
          form,
          {
            roleId: {
              type: 'validate',
              message: 'Chọn vai trò đang hoạt động trong khu trọ.',
            },
          },
          { inlineOnly: true },
        );
        return;
      }
      const grantsProblem = capabilityProblem(
        input.extraCapabilities,
        metadata.metadata,
      );
      if (grantsProblem) {
        form.setError('extraCapabilities', { message: grantsProblem });
        reportInvalidForm(
          form,
          {
            extraCapabilities: { type: 'validate', message: grantsProblem },
          },
          { inlineOnly: true },
        );
        return;
      }
      const problem =
        role && !canAssignRole(role, scope.propertyId!)
          ? 'Chọn vai trò đang hoạt động trong khu trọ.'
          : membershipProblem(
              role,
              input.extraCapabilities,
              scope.context.access?.effectiveCapabilities ?? [],
              Boolean(scope.actor?.hasGlobalPropertyAccess),
            );
      if (problem) {
        form.setError('roleId', { message: problem });
        reportInvalidForm(
          form,
          {
            roleId: { type: 'validate', message: problem },
          },
          { inlineOnly: true },
        );
        return;
      }
      mutation.mutate(input);
    },
    { inlineOnly: true },
  );
  return (
    <form
      aria-label="Phân quyền thành viên"
      onSubmit={(event) => {
        if (disabled || !changes.changed) {
          event.preventDefault();
          return;
        }
        void submit(event);
      }}
      className="min-w-0 space-y-4"
    >
      {metadata.isError && (
        <QueryState
          pending={false}
          error={metadata.error}
          retry={() => void metadata.refetch()}
        />
      )}
      <MutationFeedback
        error={
          feedback.error ??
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
      {removed.current && (
        <p role="status" className="text-sm">
          Đã gỡ thành viên khỏi khu trọ. Quay lại danh sách để tiếp tục.
        </p>
      )}
      {self && (
        <p className="text-sm">Bạn không thể thay đổi quyền của chính mình.</p>
      )}
      {initial.hasGlobalAccess && (
        <p className="text-sm">
          Owner được quản trị trong phạm vi toàn hệ thống.
        </p>
      )}
      <UnknownPermissions keys={unknown} />
      <fieldset disabled={disabled} className="min-w-0 space-y-3">
        <label htmlFor="field-roleId" className="block text-sm font-medium">
          Vai trò khu trọ
        </label>
        <Select
          value={values.roleId ?? SELECT_EMPTY_VALUE}
          onValueChange={(value) =>
            form.setValue(
              'roleId',
              value === SELECT_EMPTY_VALUE ? null : value,
              {
                shouldDirty: true,
                shouldValidate: true,
              },
            )
          }
        >
          <SelectTrigger
            id="field-roleId"
            className="max-w-xl"
            aria-invalid={Boolean(form.formState.errors.roleId)}
            aria-describedby="role-error"
          >
            <SelectValue placeholder="Chọn vai trò" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={SELECT_EMPTY_VALUE}>Chọn vai trò</SelectItem>
            {roles
              .filter(
                (candidate) =>
                  canAssignRole(candidate, scope.propertyId!) ||
                  candidate.id === values.roleId,
              )
              .map((candidate) => (
                <SelectItem
                  key={candidate.id}
                  value={candidate.id}
                  disabled={!canAssignRole(candidate, scope.propertyId!)}
                >
                  {candidate.name}
                  {!candidate.isActive ? ' (ngưng hoạt động)' : ''}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
        <FieldError
          id="role-error"
          message={form.formState.errors.roleId?.message}
        />
        <h2 className="text-base font-medium">Quyền bổ sung</h2>
        <div
          id="field-extraCapabilities"
          tabIndex={-1}
          role="group"
          aria-label="Quyền bổ sung"
          aria-describedby="grants-error"
        >
          <PermissionPicker
            invalid={Boolean(form.formState.errors.extraCapabilities)}
            describedBy="grants-error"
            metadata={metadata.metadata.filter((item) => item.propertyEligible)}
            value={values.extraCapabilities}
            baseline={role?.capabilities}
            ceiling={
              scope.actor?.hasGlobalPropertyAccess
                ? metadata.metadata
                    .filter((item) => item.propertyEligible)
                    .map((item) => item.key)
                : scope.context.access?.effectiveCapabilities ?? []
            }
            disabled={disabled || !values.roleId}
            onChange={(keys) =>
              form.setValue('extraCapabilities', keys, { shouldDirty: true })
            }
          />
        </div>
        <FieldError
          id="grants-error"
          message={form.formState.errors.extraCapabilities?.message}
        />
        <div
          role="group"
          aria-label="Thao tác thành viên"
          className="flex justify-end border-t border-destructive/30 pt-4"
        >
          <Button
            type="button"
            variant="destructive"
            icon={<UserMinus aria-hidden="true" className="size-4" />}
            aria-label="Gỡ thành viên khỏi khu trọ"
            disabled={disabled || !values.roleId}
            onClick={() => {
              feedback.setError(null);
              setConfirmation({
                accessVersion: values.accessVersion,
                roleId: null,
                extraCapabilities: [],
              });
            }}
          >
            Gỡ thành viên
          </Button>
        </div>
      </fieldset>
      <PermissionPreview
        keys={
          values.roleId
            ? resultingPermissions(role, values.extraCapabilities)
            : []
        }
        inherited={role?.capabilities}
        additional={values.extraCapabilities}
      />
      <FormActionBar
        placement="sticky"
        pending={mutation.isPending}
        unchanged={!changes.changed}
        disabledReason={
          disabled
            ? 'Cần quyền hợp lệ và dữ liệu hiện tại trước khi lưu.'
            : undefined
        }
        onCancel={cancel}
      />
      <ConfirmChange
        open={Boolean(confirmation)}
        busy={mutation.isPending}
        title={`Gỡ thành viên khỏi ${scope.context.property?.name ?? 'khu trọ'}?`}
        description={
          <>
            Người dùng <span className="break-all">{userId}</span> sẽ mất vai
            trò và toàn bộ quyền bổ sung tại khu trọ này. Quyền tại khu trọ khác
            được giữ nguyên.
          </>
        }
        onCancel={() => setConfirmation(null)}
        onConfirm={() => {
          if (confirmation && !disabled) mutation.mutate(confirmation);
        }}
      />
    </form>
  );
};
export const MemberEditor = () => {
  const { userId = '' } = useParams();
  const scope = useAccessScope();
  const enabled =
    scope.ready &&
    scope.canUsers &&
    Boolean(scope.propertyId) &&
    uuidSchema.safeParse(userId).success;
  const member = useQuery({
    queryKey: scope.keys.member(userId),
    queryFn: ({ signal }) =>
      accessApi.member(scope.propertyId!, userId, signal),
    enabled,
  });
  const roles = useQuery({
    queryKey: scope.keys.roles(),
    queryFn: ({ signal }) => accessApi.roles(scope.propertyId!, signal),
    enabled,
  });
  return (
    <AccessPage title="Phân quyền thành viên" back>
      {!enabled ? (
        <>
          <ForbiddenState />
        </>
      ) : member.data &&
        roles.data &&
        ![403, 404].includes((member.error as ApiError | null)?.status ?? 0) ? (
        <MemberForm
          key={`${scope.propertyId}:${userId}`}
          initial={member.data}
          roles={roles.data}
          userId={userId}
          reload={() => refetchQueryData(member.refetch)}
        />
      ) : (
        <QueryState
          pending={member.isPending || roles.isPending}
          error={member.error ?? roles.error}
          retry={() => {
            void member.refetch();
            void roles.refetch();
          }}
        />
      )}
    </AccessPage>
  );
};
