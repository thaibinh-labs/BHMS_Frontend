import { useQuery, useQueryClient } from '@tanstack/react-query';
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
import { floorsApi } from '../api/floor-queries';
import {
  floorCreateSchema,
  floorUpdateSchema,
  hierarchyLifecycleSchema,
  type Floor,
} from '../api/hierarchy-contracts';
import { getProperty } from '../api/properties';
import {
  floorHref,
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

export const FloorCreate = ({
  propertyId,
  buildingId,
}: {
  propertyId: string;
  buildingId: string;
}) => {
  const context = usePropertyContext();
  return (
    <PageShell
      breadcrumbCollapse="leading"
      title="Tạo tầng"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: 'Khu trọ và phòng', href: '/app/properties' },
        {
          label: context.property?.name ?? 'Khu trọ',
          href: propertyHref(propertyId),
        },
        { label: 'Tòa nhà', href: buildingHref(propertyId, buildingId) },
        { label: 'Tạo tầng' },
      ]}
      contentWidth="narrow"
      actions={[backToListAction(buildingHref(propertyId, buildingId))]}
    >
      {!context.property ? (
        <QueryState
          pending={context.status === 'loading'}
          error={context.error}
          retry={() => void context.revalidate().catch(() => undefined)}
        />
      ) : (
        <FloorForm
          propertyId={propertyId}
          buildingId={buildingId}
          mode="create"
        />
      )}
    </PageShell>
  );
};

export const FloorCreateDialog = ({
  propertyId,
  buildingId,
  close,
  restoreFocus,
}: {
  propertyId: string;
  buildingId: string;
  close: () => void;
  restoreFocus: () => void;
}) => (
  <FloorForm
    propertyId={propertyId}
    buildingId={buildingId}
    mode="create"
    close={close}
    restoreFocus={restoreFocus}
  />
);

export const FloorDialog = ({
  initial,
  mode,
  close,
  restoreFocus,
}: {
  initial: Floor;
  mode: 'edit' | 'lifecycle';
  close: () => void;
  restoreFocus: () => void;
}) => (
  <FloorForm
    propertyId={initial.propertyId}
    buildingId={initial.buildingId}
    initial={initial}
    mode={mode}
    close={close}
    restoreFocus={restoreFocus}
  />
);

const FloorForm = ({
  propertyId,
  buildingId,
  initial,
  mode,
  close,
  restoreFocus,
}: {
  propertyId: string;
  buildingId: string;
  initial?: Floor;
  mode: 'create' | 'edit' | 'lifecycle';
  close?: () => void;
  restoreFocus?: () => void;
}) => {
  const context = usePropertyContext();
  const { actor } = useSession();
  const client = useQueryClient();
  const command = usePropertyCommand(false, { propertyId, buildingId });
  const location = useLocation();
  const navigate = useNavigate();
  const guard = useOptionalUnsavedChanges();
  const parentQuery = useQuery({
    queryKey: actorQueryKey(actor, 'building', propertyId, buildingId),
    queryFn: ({ signal }) =>
      buildingsApi.detail(propertyId, buildingId, signal),
    enabled: context.can('property.read'),
  });
  const toValues = (item?: Floor) => ({
    code: item?.code ?? '',
    name: item?.name ?? '',
    displayOrder: item?.displayOrder?.toString() ?? '',
  });
  const [snapshot, setSnapshot] = React.useState(initial);
  const [values, setValues] = React.useState(toValues(initial));
  const [reason, setReason] = React.useState('');
  const [confirmed, setConfirmed] = React.useState(false);
  const [created, setCreated] = React.useState<Floor | null>(null);
  const [loading, setLoading] = React.useState(false);
  const changes = useFormChanges({
    values,
    initialValues: values,
    project: (value) => {
      const order = floorCreateSchema.shape.displayOrder.safeParse(
        value.displayOrder.trim() || null,
      );
      return {
        code: value.code.trim(),
        name: value.name.trim(),
        displayOrder: order.success ? order.data : value.displayOrder.trim(),
      };
    },
  });
  const dirty = !created && (changes.changed || Boolean(reason) || confirmed);
  const busy = command.busy || command.isRecovering || loading;
  useDirtyForm(dirty, busy);
  const recover = useHierarchyRecovery(command, close);
  const back = hierarchyParentReturnHref(
    location.search,
    buildingHref(propertyId, buildingId),
    propertyId,
  );
  const needsActive = mode !== 'lifecycle' || snapshot?.status === 'inactive';
  const allowed =
    context.can('property.manage') &&
    (!snapshot ||
      client.getQueryState(
        actorQueryKey(actor, 'floor', propertyId, buildingId, snapshot.id),
      )?.status !== 'error') &&
    !parentQuery.isError &&
    Boolean(parentQuery.data) &&
    (!needsActive ||
      (context.property?.status === 'active' &&
        parentQuery.data?.status === 'active'));
  const latest = snapshot
    ? client.getQueryData<Floor>(
        actorQueryKey(actor, 'floor', propertyId, buildingId, snapshot.id),
      )
    : undefined;
  const stale = Boolean(
    snapshot && latest && snapshot.version !== latest.version,
  );
  const title =
    mode === 'create'
      ? 'Tạo tầng'
      : mode === 'edit'
        ? 'Chỉnh sửa tầng'
        : snapshot?.status === 'active'
          ? 'Ngưng hoạt động tầng'
          : 'Kích hoạt lại tầng';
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
        const building = await buildingsApi.detail(propertyId, buildingId);
        client.setQueryData(
          actorQueryKey(actor, 'building', propertyId, buildingId),
          building,
        );
        await context.revalidate();
        if (snapshot) {
          const next = await floorsApi.detail(
            propertyId,
            buildingId,
            snapshot.id,
          );
          client.setQueryData(
            actorQueryKey(actor, 'floor', propertyId, buildingId, next.id),
            next,
          );
          setSnapshot(next);
          setValues(toValues(next));
          changes.acceptReload(toValues(next));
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
            ? command.validate(floorCreateSchema, {
                ...values,
                displayOrder: values.displayOrder.trim() || null,
              })
            : mode === 'edit'
              ? command.validate(floorUpdateSchema, {
                  name: values.name,
                  displayOrder: values.displayOrder.trim() || null,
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
          const building = await buildingsApi.detail(propertyId, buildingId);
          client.setQueryData(
            actorQueryKey(actor, 'building', propertyId, buildingId),
            building,
          );
          if (
            needsActive &&
            (parent.status !== 'active' || building.status !== 'active')
          )
            throw {
              kind: 'lifecycle-conflict',
              status: 409,
              title: 'Khu trọ và tòa nhà phải đang hoạt động.',
              fieldErrors: {},
            };
          return mode === 'create'
            ? floorsApi.create(
                propertyId,
                buildingId,
                floorCreateSchema.parse(input),
              )
            : mode === 'edit'
              ? floorsApi.update(
                  propertyId,
                  buildingId,
                  snapshot!.id,
                  floorUpdateSchema.parse(input),
                )
              : floorsApi.lifecycle(
                  propertyId,
                  buildingId,
                  snapshot!,
                  hierarchyLifecycleSchema.parse(input),
                );
        });
        if (!result) return;
        client.setQueryData(
          actorQueryKey(actor, 'floor', propertyId, buildingId, result.id),
          result,
        );
        setSnapshot(result);
        setValues(toValues(result));
        changes.acceptCommitted(toValues(result));
        setReason('');
        setConfirmed(false);
        if (mode === 'create') setCreated(result);
        if (await command.finish()) {
          if (mode === 'create' && !close) {
            const action = () =>
              navigate(floorHref(propertyId, buildingId, result.id, back));
            if (guard) guard.approved(action);
            else action();
          } else close?.();
        }
      }}
    >
      <HierarchyFormBody modal={Boolean(close)}>
        <QueryState
          pending={parentQuery.isPending && context.status === 'ready'}
          error={parentQuery.error}
          retry={async () => {
            if (busy) return;
            setLoading(true);
            try {
              await parentQuery.refetch();
            } finally {
              setLoading(false);
            }
          }}
        />
        <fieldset
          disabled={busy || Boolean(created)}
          className={
            mode === 'lifecycle' ? 'space-y-4' : 'grid gap-4 sm:grid-cols-2'
          }
        >
          {mode === 'lifecycle' ? (
            <>
              <p className="text-sm">
                Không tự thay đổi khu trọ, tòa nhà hoặc phân quyền.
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
                Tôi xác nhận thao tác với tầng này.
              </label>
              <FieldError
                id="error-confirmation"
                message={command.errors.confirmation}
              />
            </>
          ) : (
            <>
              <PropertyField
                label="Mã tầng"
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
                label="Tên tầng"
                name="name"
                maxLength={200}
                value={values.name}
                error={command.errors.name}
                onChange={(event) =>
                  setValues({ ...values, name: event.target.value })
                }
              />
              <PropertyField
                label="Thứ tự hiển thị"
                name="displayOrder"
                inputMode="numeric"
                value={values.displayOrder}
                error={command.errors.displayOrder}
                onChange={(event) =>
                  setValues({ ...values, displayOrder: event.target.value })
                }
              />
            </>
          )}
        </fieldset>
        {(!allowed || stale || command.error || command.refreshFailed) && (
          <div
            role="region"
            aria-label="Khôi phục tầng"
            className="space-y-3 rounded-control border p-3"
          >
            <p>
              {command.refreshFailed
                ? 'Đã lưu thay đổi. Chưa tải lại được dữ liệu.'
                : command.error?.kind === 'unexpected'
                  ? 'Chưa xác định kết quả ghi. Kiểm tra dữ liệu trước khi thử lại.'
                  : !allowed
                    ? 'Cần quyền quản lý và khu trọ và tòa nhà đang hoạt động để thực hiện thao tác này. Bản nháp vẫn được giữ.'
                    : command.error?.kind === 'lifecycle-conflict'
                      ? 'Không thể chuyển trạng thái. Kiểm tra khu trọ và tòa nhà; bản nháp vẫn được giữ.'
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
                leave(
                  snapshot
                    ? floorHref(propertyId, buildingId, snapshot.id)
                    : back,
                )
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
                  leave(floorHref(propertyId, buildingId, created.id, back))
                }
              >
                Mở tầng đã tạo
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
              ? 'Tạo tầng'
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
