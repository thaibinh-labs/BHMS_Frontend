import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { useLocation, useNavigate } from 'react-router';

import {
  FormActionBar,
  PageShell,
  backToListAction,
} from '@/components/layouts';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/form/field-error';
import { QueryState } from '@/features/access/components/access-common';
import { useFormChanges } from '@/lib/form-changes';
import { actorQueryKey, usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import { buildingsApi } from '../api/building-queries';
import {
  buildingCreateSchema,
  buildingUpdateSchema,
  hierarchyLifecycleSchema,
  type Building,
} from '../api/hierarchy-contracts';
import { getProperty } from '../api/properties';
import {
  buildingHref,
  propertyHref,
  hierarchyParentReturnHref,
} from '../lib/property-navigation';

import {
  HierarchyFormDialog,
  HierarchyFormBody,
  HierarchyFormFooter,
  hierarchyFormClass,
  useHierarchyRecovery,
} from './hierarchy-form-dialog';
import { PropertyField, usePropertyCommand } from './property-form';

export const BuildingCreate = ({ propertyId }: { propertyId: string }) => {
  const context = usePropertyContext();
  return (
    <PageShell
      breadcrumbCollapse="leading"
      title="Tạo tòa nhà"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: 'Khu trọ và phòng', href: '/app/properties' },
        {
          label: context.property?.name ?? 'Khu trọ',
          href: propertyHref(propertyId),
        },
        { label: 'Tạo tòa nhà' },
      ]}
      contentWidth="narrow"
      actions={[backToListAction(propertyHref(propertyId))]}
    >
      {!context.property ? (
        <QueryState
          pending={context.status === 'loading'}
          error={context.error}
          retry={() => void context.revalidate().catch(() => undefined)}
        />
      ) : (
        <BuildingForm propertyId={propertyId} mode="create" />
      )}
    </PageShell>
  );
};

export const BuildingCreateDialog = ({
  propertyId,
  close,
  restoreFocus,
}: {
  propertyId: string;
  close: () => void;
  restoreFocus: () => void;
}) => (
  <BuildingForm
    propertyId={propertyId}
    mode="create"
    close={close}
    restoreFocus={restoreFocus}
  />
);

export const BuildingDialog = ({
  initial,
  mode,
  close,
  restoreFocus,
}: {
  initial: Building;
  mode: 'edit' | 'lifecycle';
  close: () => void;
  restoreFocus: () => void;
}) => (
  <BuildingForm
    propertyId={initial.propertyId}
    initial={initial}
    mode={mode}
    close={close}
    restoreFocus={restoreFocus}
  />
);

const BuildingForm = ({
  propertyId,
  initial,
  mode,
  close,
  restoreFocus,
}: {
  propertyId: string;
  initial?: Building;
  mode: 'create' | 'edit' | 'lifecycle';
  close?: () => void;
  restoreFocus?: () => void;
}) => {
  const context = usePropertyContext();
  const { actor } = useSession();
  const client = useQueryClient();
  const command = usePropertyCommand(false, { propertyId });
  const location = useLocation();
  const navigate = useNavigate();
  const guard = useOptionalUnsavedChanges();
  const [snapshot, setSnapshot] = React.useState(initial);
  const [values, setValues] = React.useState({
    code: initial?.code ?? '',
    name: initial?.name ?? '',
  });
  const [reason, setReason] = React.useState('');
  const [confirmed, setConfirmed] = React.useState(false);
  const [created, setCreated] = React.useState<Building | null>(null);
  const [loading, setLoading] = React.useState(false);
  const changes = useFormChanges({
    values,
    initialValues: values,
    project: (value) => ({ code: value.code.trim(), name: value.name.trim() }),
  });
  const dirty = !created && (changes.changed || Boolean(reason) || confirmed);
  const busy = command.busy || command.isRecovering || loading;
  useDirtyForm(dirty, busy);
  const recover = useHierarchyRecovery(command, close);
  const back = hierarchyParentReturnHref(
    location.search,
    propertyHref(propertyId),
    propertyId,
  );
  const needsActive = mode !== 'lifecycle' || snapshot?.status === 'inactive';
  const allowed =
    context.can('property.manage') &&
    (!snapshot ||
      client.getQueryState(
        actorQueryKey(actor, 'building', propertyId, snapshot.id),
      )?.status !== 'error') &&
    (!needsActive || context.property?.status === 'active');
  const latest = snapshot
    ? client.getQueryData<Building>(
        actorQueryKey(actor, 'building', propertyId, snapshot.id),
      )
    : undefined;
  const stale = Boolean(
    snapshot && latest && snapshot.version !== latest.version,
  );
  const title =
    mode === 'create'
      ? 'Tạo tòa nhà'
      : mode === 'edit'
        ? 'Chỉnh sửa tòa nhà'
        : snapshot?.status === 'active'
          ? 'Ngưng hoạt động tòa nhà'
          : 'Kích hoạt lại tòa nhà';
  const leave = (path?: string) => {
    const action = () => {
      close?.();
      if (path) navigate(path);
    };
    if (busy) return;
    if (close && !path && mode !== 'lifecycle') {
      action();
      return;
    }
    if (guard)
      guard.requestAction(action, { afterDialogClose: Boolean(close) });
    else action();
  };
  const reload = () => {
    const action = async () => {
      setLoading(true);
      try {
        const parent = await getProperty(propertyId);
        client.setQueryData(
          actorQueryKey(actor, 'property', propertyId),
          parent,
        );
        await context.revalidate();
        if (snapshot) {
          const next = await buildingsApi.detail(propertyId, snapshot.id);
          client.setQueryData(
            actorQueryKey(actor, 'building', propertyId, next.id),
            next,
          );
          setSnapshot(next);
          setValues(next);
          changes.acceptReload(next);
        }
        setReason('');
        setConfirmed(false);
        command.setError(null);
        command.setErrors({});
      } catch (cause) {
        command.fail(cause);
      } finally {
        setLoading(false);
      }
    };
    if (guard && dirty) guard.requestAction(() => void action());
    else void action();
  };
  const form = (
    <form
      noValidate
      aria-label={title}
      className={hierarchyFormClass(Boolean(close))}
      onSubmit={async (event) => {
        event.preventDefault();
        if (
          busy ||
          command.blocked ||
          !allowed ||
          stale ||
          created ||
          (mode === 'edit' && !changes.changed)
        )
          return;
        const input =
          mode === 'create'
            ? command.validate(buildingCreateSchema, values)
            : mode === 'edit'
              ? command.validate(buildingUpdateSchema, {
                  name: values.name,
                  version: snapshot!.version,
                })
              : command.validate(hierarchyLifecycleSchema, {
                  reason,
                  version: snapshot!.version,
                });
        if (!input) return;
        if (mode === 'lifecycle' && !confirmed) {
          command.setErrors({
            confirmation: 'Xác nhận thao tác trước khi tiếp tục.',
          });
          return;
        }
        const result = await command.run(async () => {
          const parent = await getProperty(propertyId);
          client.setQueryData(
            actorQueryKey(actor, 'property', propertyId),
            parent,
          );
          if (needsActive && parent.status !== 'active')
            throw {
              kind: 'lifecycle-conflict',
              status: 409,
              title: 'Khu trọ phải đang hoạt động.',
              fieldErrors: {},
            };
          return mode === 'create'
            ? buildingsApi.create(propertyId, buildingCreateSchema.parse(input))
            : mode === 'edit'
              ? buildingsApi.update(
                  propertyId,
                  snapshot!.id,
                  buildingUpdateSchema.parse(input),
                )
              : buildingsApi.lifecycle(
                  propertyId,
                  snapshot!,
                  hierarchyLifecycleSchema.parse(input),
                );
        });
        if (!result) return;
        client.setQueryData(
          actorQueryKey(actor, 'building', propertyId, result.id),
          result,
        );
        setSnapshot(result);
        setValues(result);
        changes.acceptCommitted(result);
        setReason('');
        setConfirmed(false);
        if (mode === 'create') setCreated(result);
        if (await command.finish()) {
          if (mode === 'create' && !close) {
            const action = () =>
              navigate(buildingHref(propertyId, result.id, back));
            if (guard) guard.approved(action);
            else action();
          } else close?.();
        }
      }}
    >
      <HierarchyFormBody modal={Boolean(close)}>
        <fieldset
          disabled={busy || Boolean(created)}
          className={
            mode === 'lifecycle' ? 'space-y-4' : 'grid gap-4 sm:grid-cols-2'
          }
        >
          {mode === 'lifecycle' ? (
            <>
              <p className="text-sm">
                Không tự thay đổi tầng hoặc phân quyền. Tầng đang hoạt động có
                thể ngăn việc ngưng tòa nhà.
              </p>
              <PropertyField
                label="Lý do"
                name="reason"
                value={reason}
                maxLength={500}
                error={command.errors.reason}
                onChange={(event) => setReason(event.target.value)}
              />
              <label
                className="flex min-h-11 items-center gap-3"
                htmlFor="field-confirmation"
              >
                <input
                  id="field-confirmation"
                  name="confirmation"
                  type="checkbox"
                  checked={confirmed}
                  onChange={(event) => setConfirmed(event.target.checked)}
                  aria-invalid={Boolean(command.errors.confirmation)}
                  aria-describedby={
                    command.errors.confirmation
                      ? 'error-confirmation'
                      : undefined
                  }
                />
                Tôi xác nhận thao tác với tòa nhà này.
              </label>
              <FieldError
                id="error-confirmation"
                message={command.errors.confirmation}
              />
            </>
          ) : (
            <>
              <PropertyField
                label="Mã tòa nhà"
                name="code"
                readOnly={mode !== 'create'}
                maxLength={32}
                value={values.code}
                error={command.errors.code}
                onChange={(event) =>
                  setValues({ ...values, code: event.target.value })
                }
              />
              <PropertyField
                label="Tên tòa nhà"
                name="name"
                maxLength={200}
                value={values.name}
                error={command.errors.name}
                onChange={(event) =>
                  setValues({ ...values, name: event.target.value })
                }
              />
            </>
          )}
        </fieldset>
        {(!allowed || stale || command.error || command.refreshFailed) && (
          <div
            role="region"
            aria-label="Khôi phục tòa nhà"
            className="space-y-3 rounded-control border p-3"
          >
            <p>
              {command.refreshFailed
                ? 'Đã lưu thay đổi. Chưa tải lại được dữ liệu.'
                : command.error?.kind === 'unexpected'
                  ? 'Chưa xác định kết quả ghi. Kiểm tra dữ liệu trước khi thử lại.'
                  : !allowed
                    ? 'Cần quyền quản lý và khu trọ đang hoạt động để thực hiện thao tác này. Bản nháp vẫn được giữ.'
                    : command.error?.kind === 'lifecycle-conflict'
                      ? 'Không thể chuyển trạng thái. Kiểm tra khu trọ và danh sách tầng; bản nháp vẫn được giữ.'
                      : 'Bản nháp vẫn được giữ. Tải lại dữ liệu trước khi tiếp tục.'}
            </p>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={reload}
            >
              Tải lại dữ liệu
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() =>
                leave(snapshot ? buildingHref(propertyId, snapshot.id) : back)
              }
            >
              Kiểm tra cấu trúc
            </Button>
            {command.refreshFailed && (
              <Button
                type="button"
                disabled={busy}
                onClick={() => void recover()}
              >
                Thử tải lại dữ liệu
              </Button>
            )}
            {created && (
              <Button
                type="button"
                disabled={busy}
                onClick={() =>
                  leave(buildingHref(propertyId, created.id, back))
                }
              >
                Mở tòa nhà đã tạo
              </Button>
            )}
            {mode === 'create' && command.error?.kind === 'unexpected' && (
              <Button type="button" onClick={() => command.setError(null)}>
                Đã kiểm tra, cho phép thử lại
              </Button>
            )}
          </div>
        )}
      </HierarchyFormBody>
      <HierarchyFormFooter modal={Boolean(close)}>
        <FormActionBar
          pending={busy}
          unchanged={mode === 'edit' && !changes.changed}
          disabledReason={
            command.blocked || !allowed || stale || created
              ? 'Cần kiểm tra lại dữ liệu và quyền thực hiện.'
              : undefined
          }
          submitLabel={
            mode === 'create'
              ? 'Tạo tòa nhà'
              : mode === 'edit'
                ? 'Lưu thay đổi'
                : 'Xác nhận'
          }
          onCancel={() => leave(close ? undefined : back)}
        />
      </HierarchyFormFooter>
    </form>
  );
  if (mode === 'create' && !close) return form;
  return (
    <HierarchyFormDialog
      title={title}
      busy={busy}
      close={() => leave()}
      restoreFocus={restoreFocus}
    >
      {form}
    </HierarchyFormDialog>
  );
};
