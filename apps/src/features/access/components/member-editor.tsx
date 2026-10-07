import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { useParams } from 'react-router';
import { z } from 'zod';

import { ForbiddenState } from '@/components/states';
import { Button } from '@/components/ui/button';
import {
  uuidSchema,
  type PropertyAccess,
  type AccessRole,
  type MemberAccessWrite,
} from '@/lib/api-contracts';
import type { ApiError } from '@/lib/api-error';
import {
  handleSubmitWithFeedback,
  reportInvalidForm,
} from '@/lib/form-feedback';
import { refetchQueryData } from '@/lib/react-query';
import { useDirtyForm } from '@/lib/unsaved-changes';

import { accessApi } from '../api/access';
import {
  canAssignRole,
  membershipProblem,
  resultingPermissions,
} from '../lib/access-policy';

import {
  AccessFrame,
  QueryState,
  useAccessScope,
  useCapabilities,
  PermissionPicker,
  PermissionPreview,
  MutationFeedback,
  ConfirmChange,
  useMutationFeedback,
  BackToAccess,
} from './access-common';
import {
  applyServerErrors,
  EditorActions,
  FieldError,
  useEditorAuthority,
  ValidationSummary,
} from './editor-form';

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
  const feedback = useMutationFeedback(`member:${userId}`);
  const [confirmation, setConfirmation] =
    React.useState<MemberAccessWrite | null>(null);
  const values = form.watch();
  const role = roles.find((candidate) => candidate.id === values.roleId);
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
      form.reset({
        accessVersion: result.accessVersion,
        roleId: result.roleId,
        extraCapabilities: result.extraCapabilities,
      });
      await feedback.afterSave();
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
    mutation.isPending ||
    scope.context.isValidating ||
    feedback.error?.kind === 'forbidden' ||
    feedback.refreshFailed;
  const submit = handleSubmitWithFeedback(form, (input) => {
    if (disabled) return;
    feedback.setError(null);
    if (input.roleId === null) {
      form.setError('roleId', {
        message: 'Chọn vai trò đang hoạt động trong khu trọ.',
      });
      reportInvalidForm(form, {
        roleId: {
          type: 'validate',
          message: 'Chọn vai trò đang hoạt động trong khu trọ.',
        },
      });
      return;
    }
    const problem = membershipProblem(
      role,
      input.extraCapabilities,
      scope.context.access?.effectiveCapabilities ?? [],
      Boolean(scope.actor?.hasGlobalPropertyAccess),
    );
    if (problem) {
      form.setError('roleId', { message: problem });
      reportInvalidForm(form, {
        roleId: { type: 'validate', message: problem },
      });
      return;
    }
    mutation.mutate(input);
  });
  return (
    <form onSubmit={submit} className="space-y-4">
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
        onReload={() =>
          void reload().then((data) => {
            if (data) {
              form.reset({
                accessVersion: data.accessVersion,
                roleId: data.roleId,
                extraCapabilities: data.extraCapabilities,
              });
              feedback.setError(null);
            }
          })
        }
      />
      <ValidationSummary errors={form.formState.errors} />
      {self && (
        <p className="text-sm">Bạn không thể thay đổi quyền của chính mình.</p>
      )}
      {initial.hasGlobalAccess && (
        <p className="text-sm">
          Owner được quản trị trong phạm vi toàn hệ thống.
        </p>
      )}
      <fieldset disabled={disabled} className="space-y-3">
        <label htmlFor="field-roleId" className="block text-sm font-medium">
          Vai trò khu trọ
        </label>
        <select
          id="field-roleId"
          className="min-h-11 w-full max-w-xl rounded-control border border-input bg-input-surface px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          aria-invalid={Boolean(form.formState.errors.roleId)}
          aria-describedby="role-error"
          value={values.roleId ?? ''}
          onChange={(event) =>
            form.setValue('roleId', event.target.value || null, {
              shouldDirty: true,
              shouldValidate: true,
            })
          }
        >
          <option value="">Chọn vai trò</option>
          {roles
            .filter(
              (candidate) =>
                canAssignRole(candidate, scope.propertyId!) ||
                candidate.id === values.roleId,
            )
            .map((candidate) => (
              <option
                key={candidate.id}
                value={candidate.id}
                disabled={!canAssignRole(candidate, scope.propertyId!)}
              >
                {candidate.name}
                {!candidate.isActive ? ' (ngưng hoạt động)' : ''}
              </option>
            ))}
        </select>
        <FieldError
          id="role-error"
          message={form.formState.errors.roleId?.message}
        />
        <Button
          type="button"
          variant="outline"
          className="border-destructive text-destructive-text hover:bg-destructive-surface"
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
          Gỡ thành viên khỏi khu trọ
        </Button>
        <h2 className="text-base font-medium">Quyền bổ sung</h2>
        <div id="field-extraCapabilities" tabIndex={-1}>
          <PermissionPicker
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
      <EditorActions
        busy={mutation.isPending}
        disabled={disabled || (metadata.canCatalog && !metadata.data)}
      />
      <ConfirmChange
        open={Boolean(confirmation)}
        busy={mutation.isPending}
        title="Gỡ thành viên khỏi khu trọ?"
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
    queryKey: scope.key('member', userId),
    queryFn: ({ signal }) =>
      accessApi.member(scope.propertyId!, userId, signal),
    enabled,
  });
  const roles = useQuery({
    queryKey: scope.key('roles'),
    queryFn: ({ signal }) => accessApi.roles(scope.propertyId!, signal),
    enabled,
  });
  return (
    <AccessFrame>
      {!enabled ? (
        <>
          <ForbiddenState />
          <BackToAccess />
        </>
      ) : member.data && roles.data ? (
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
    </AccessFrame>
  );
};
