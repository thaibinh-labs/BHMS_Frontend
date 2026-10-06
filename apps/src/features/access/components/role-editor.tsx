import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router';
import { z } from 'zod';

import { ForbiddenState } from '@/components/states';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { uuidSchema, type AccessRole } from '@/lib/api-contracts';
import type { ApiError } from '@/lib/api-error';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import { accessApi } from '../api/access';
import {
  fitsCeiling,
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
  PermissionPicker,
  PermissionPreview,
  QueryState,
  useAccessScope,
  useCapabilities,
  useMutationFeedback,
} from './access-common';
import {
  applyServerErrors,
  EditorActions,
  FieldError,
  useEditorAuthority,
  ValidationSummary,
} from './editor-form';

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
  const feedback = useMutationFeedback();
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
      feedback.setError(error);
      applyServerErrors(form, error);
    },
  });
  useDirtyForm(form.formState.isDirty, mutation.isPending);
  const disabled =
    !editable ||
    !authority.checked ||
    mutation.isPending ||
    scope.context.isValidating ||
    feedback.error?.kind === 'forbidden';
  const submit = form.handleSubmit((input) => {
    if (disabled) return;
    feedback.setError(null);
    feedback.setNotice('');
    if (initial?.isActive && !input.isActive) setConfirmation(input);
    else mutation.mutate(input);
  });
  const allowedMetadata = metadata.metadata.filter(
    (item) => initial?.isProtected || item.propertyEligible,
  );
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
        notice={feedback.notice}
        onReload={() =>
          void reload().then((data) => {
            if (data) {
              form.reset(data);
              feedback.setError(null);
            }
          })
        }
      />
      <ValidationSummary errors={form.formState.errors} />
      {!editable && (
        <p className="text-sm">
          Vai trò này chỉ được xem trong phạm vi hiện tại. Vai trò dùng chung
          được sửa tại phạm vi toàn hệ thống.
        </p>
      )}
      <div className="space-y-1">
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
          aria-describedby="name-error"
        />
        <FieldError
          id="name-error"
          message={form.formState.errors.name?.message}
        />
      </div>
      <label
        htmlFor="role-active"
        className="flex min-h-11 items-center gap-2 text-sm"
      >
        <Checkbox
          id="role-active"
          aria-label="Vai trò hoạt động"
          checked={values.isActive}
          disabled={disabled || Boolean(initial?.isProtected)}
          onCheckedChange={(checked) =>
            form.setValue('isActive', checked === true, { shouldDirty: true })
          }
        />
        Vai trò hoạt động
      </label>
      {initial?.isProtected && (
        <p className="text-sm text-muted-foreground">
          Owner phải hoạt động và giữ hai quyền quản trị được bảo vệ.
        </p>
      )}
      <div id="field-capabilities" tabIndex={-1}>
        <PermissionPicker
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
        id="capabilities-error"
        message={form.formState.errors.capabilities?.message}
      />
      <PermissionPreview keys={values.capabilities} />
      <EditorActions
        disabled={disabled || (metadata.canCatalog && !metadata.data)}
        busy={mutation.isPending}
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
    <AccessFrame title={create ? 'Tạo vai trò khu trọ' : 'Chi tiết vai trò'}>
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
              (await query.refetch()).data?.find((item) => item.id === roleId)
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
        />
      )}
    </AccessFrame>
  );
};
