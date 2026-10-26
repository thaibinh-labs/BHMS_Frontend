import { useQuery } from '@tanstack/react-query';
import { History, Plus, Save } from 'lucide-react';
import { useLocation, useParams } from 'react-router';

import { FormActionBar } from '@/components/layouts';
import { ForbiddenState, QueryState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/form/field-error';
import { InputField } from '@/components/ui/form/input-field';
import { Switch } from '@/components/ui/form/switch';
import { auditEntry } from '@/config/audit-entry';
import { uuidSchema } from '@/lib/api-contracts';
import type { ApiError } from '@/lib/api-error';
import { refetchQueryData } from '@/lib/react-query';

import { accessApi } from '../api/access';
import type { AccessRole } from '../api/access-contracts';
import { useAccessScope } from '../hooks/use-access-scope';
import { useRoleEditor } from '../hooks/use-role-editor';
import { accessDetailHref, accessListHref } from '../lib/access-navigation';
import { protectedCapabilities } from '../lib/access-policy';

import {
  ConfirmChange,
  MissingRecord,
  MutationFeedback,
  UnknownPermissions,
} from './access-common';
import { AccessPage } from './access-page';
import { RolePermissionMatrix } from './role-permission-matrix';

const RoleForm = ({
  initial,
  reload,
}: {
  initial: AccessRole | null;
  reload: () => Promise<AccessRole | undefined>;
}) => {
  const {
    scope,
    navigate,
    location,
    metadata,
    editable,
    authority,
    form,
    values,
    created,
    feedback,
    confirmation,
    setConfirmation,
    mutation,
    changes,
    reloadExplicitly,
    cancel,
    unknown,
    disabled,
    submit,
    allowedMetadata,
  } = useRoleEditor({ initial, reload });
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
          <InputField
            label="Tên vai trò"
            className="min-w-0 max-w-md"
            maxLength={128}
            readOnly={Boolean(initial)}
            disabled={disabled}
            {...form.register('name')}
            error={form.formState.errors.name?.message}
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
          submitIcon={
            initial ? (
              <Save aria-hidden="true" className="size-4" />
            ) : (
              <Plus aria-hidden="true" className="size-4" />
            )
          }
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
  const location = useLocation();
  const create = roleId === 'new';
  const allowed = create
    ? Boolean(scope.propertyId && scope.canRoles)
    : uuidSchema.safeParse(roleId).success &&
      (scope.global ? scope.canRoles : scope.canRoles || scope.canUsers);
  const query = useQuery({
    queryKey: scope.keys.roles(),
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
      actions={
        role &&
        !query.isError &&
        (role.propertyId
          ? role.propertyId === scope.propertyId &&
            scope.context.can('audit.read')
          : scope.actor?.isActive &&
            scope.actor.hasGlobalPropertyAccess &&
            scope.actor.globalCapabilities.includes('audit.read'))
          ? [
              {
                id: 'role-history',
                kind: 'link',
                label: 'Lịch sử vai trò',
                shortLabel: 'Lịch sử',
                icon: <History aria-hidden="true" />,
                to: auditEntry(
                  role.propertyId,
                  'Role',
                  role.id,
                  role.propertyId
                    ? location.pathname + location.search
                    : `${location.pathname}?scope=all`,
                ),
              },
            ]
          : []
      }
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
