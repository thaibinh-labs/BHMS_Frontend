import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { z } from 'zod';

import {
  FormActionBar,
  PageShell,
  backToListAction,
} from '@/components/layouts';
import { ForbiddenState } from '@/components/states';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { FieldError } from '@/components/ui/form/field-error';
import { Input } from '@/components/ui/input';
import type { Property } from '@/lib/api-contracts';
import { useFormChanges } from '@/lib/form-changes';
import { focusInvalidField } from '@/lib/form-feedback';
import { useOperationFeedback } from '@/lib/operation-feedback';
import { actorQueryKey, usePropertyContext } from '@/lib/property-context';
import {
  invalidateQueriesAndWait,
  withQueryFeedbackOwner,
} from '@/lib/react-query';
import { useSession } from '@/lib/session/session-provider';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import {
  propertyCreateSchema,
  propertyUpdateSchema,
  hierarchyLifecycleSchema,
  type PropertyCreate as PropertyCreateInput,
} from '../api/hierarchy-contracts';
import { getProperty, propertiesApi } from '../api/properties';
import { propertyHref, propertyReturnHref } from '../lib/property-navigation';

type Errors = Record<string, string>;
const empty: PropertyCreateInput = {
  code: '',
  name: '',
  address: null,
  description: null,
};
const project = (value: PropertyCreateInput) => ({
  code: value.code.trim(),
  name: value.name.trim(),
  address: value.address?.trim() || null,
  description: value.description?.trim() || null,
});

export const usePropertyCommand = (
  global: boolean,
  scope?: { propertyId: string; buildingId?: string },
) => {
  const session = useSession();
  const context = usePropertyContext();
  const client = useQueryClient();
  const [busy, setBusy] = React.useState(false);
  const running = React.useRef(false);
  const [errors, setErrors] = React.useState<Errors>({});
  const ownsQuery = (query: { queryKey: readonly unknown[] }) => {
    const [prefix, actorId, , resource, propertyId, buildingId] =
      query.queryKey;
    if (prefix !== 'actor' || actorId !== session.actor?.id) return false;
    if (
      ![
        'property',
        'properties',
        'property-access',
        'buildings',
        'building',
        'floors',
        'floor',
      ].includes(String(resource))
    )
      return false;
    if (!scope || resource === 'properties') return true;
    if (propertyId !== scope.propertyId) return false;
    return (
      !scope.buildingId ||
      !['floors', 'floor'].includes(String(resource)) ||
      buildingId === scope.buildingId
    );
  };
  const feedback = useOperationFeedback({
    actorId: session.actor?.id,
    resource: 'properties:command',
    refresh: () =>
      withQueryFeedbackOwner(client, ownsQuery, async () => {
        const results = await Promise.allSettled([
          invalidateQueriesAndWait(client, ownsQuery),
          session.revalidateActor(),
        ]);
        const rejected = results.find((result) => result.status === 'rejected');
        if (rejected?.status === 'rejected') throw rejected.reason;
      }),
  });
  React.useEffect(() => {
    const first = Object.keys(errors)[0];
    if (first) focusInvalidField(first);
  }, [errors]);
  const validate = <Schema extends z.ZodTypeAny>(
    schema: Schema,
    value: unknown,
  ): z.output<Schema> | null => {
    const result = schema.safeParse(value);
    setErrors(
      result.success
        ? {}
        : Object.fromEntries(
            result.error.issues.map((issue) => [
              issue.path.join('.'),
              issue.message,
            ]),
          ),
    );
    return result.success ? result.data : null;
  };
  const authorize = async () => {
    const current = await session.revalidateActor();
    const access = global ? null : await context.revalidate();
    if (
      !current ||
      !current.isActive ||
      current.id !== session.actor?.id ||
      (global
        ? !current.hasGlobalPropertyAccess ||
          !current.globalCapabilities.includes('property.create')
        : !access?.effectiveCapabilities.includes('property.manage'))
    )
      throw {
        kind: 'forbidden',
        status: 403,
        title: 'Không có quyền thực hiện',
        fieldErrors: {},
      };
  };
  const blocked =
    Boolean(
      feedback.error &&
        [
          'concurrency-conflict',
          'unexpected',
          'forbidden',
          'not-found',
          'authentication-required',
          'rate-limited',
        ].includes(feedback.error.kind),
    ) || feedback.refreshFailed;
  const run = async <T,>(write: () => Promise<T>): Promise<T | null> => {
    if (running.current || blocked) return null;
    running.current = true;
    setBusy(true);
    setErrors({});
    feedback.setError(null);
    try {
      await authorize();
      return await write();
    } catch (cause) {
      feedback.fail(cause);
      const fields =
        (cause as { fieldErrors?: Record<string, string[]> }).fieldErrors ?? {};
      setErrors(
        Object.fromEntries(
          Object.entries(fields).map(([key, messages]) => [
            key.split('.').pop()!.toLowerCase() === 'displayorder'
              ? 'displayOrder'
              : key.split('.').pop()!.toLowerCase(),
            messages.join(' '),
          ]),
        ),
      );
      if ((cause as { code?: string }).code === 'duplicate_resource')
        setErrors({ code: 'Mã đã được sử dụng trong phạm vi này.' });
      return null;
    } finally {
      running.current = false;
      setBusy(false);
    }
  };
  const finish = async () => {
    running.current = true;
    setBusy(true);
    try {
      return await feedback.afterSave();
    } finally {
      running.current = false;
      setBusy(false);
    }
  };
  const accept = (value: Property) =>
    client.setQueryData(
      actorQueryKey(session.actor, 'property', value.id),
      value,
    );
  return {
    ...feedback,
    finish,
    busy,
    blocked,
    errors,
    setErrors,
    validate,
    authorize,
    run,
    accept,
    client,
  };
};

export const PropertyField = ({
  label,
  name,
  error,
  ...props
}: React.ComponentProps<typeof Input> & {
  label: string;
  name: string;
  error?: string;
}) => (
  <div className="grid gap-2">
    <label htmlFor={`field-${name}`} className="text-sm font-medium">
      {label}
    </label>
    <Input
      {...props}
      id={`field-${name}`}
      name={name}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `error-${name}` : undefined}
    />
    <FieldError id={`error-${name}`} message={error} />
  </div>
);

const PropertyFields = ({
  values,
  setValues,
  errors,
  create,
}: {
  values: PropertyCreateInput;
  setValues: React.Dispatch<React.SetStateAction<PropertyCreateInput>>;
  errors: Errors;
  create: boolean;
}) => (
  <>
    <PropertyField
      label="Mã khu trọ"
      name="code"
      value={values.code}
      readOnly={!create}
      maxLength={32}
      onChange={(event) => setValues({ ...values, code: event.target.value })}
      error={errors.code}
    />
    <p className="text-sm text-muted-foreground">
      Mã không thể thay đổi sau khi tạo.
    </p>
    <PropertyField
      label="Tên khu trọ"
      name="name"
      value={values.name}
      maxLength={200}
      onChange={(event) => setValues({ ...values, name: event.target.value })}
      error={errors.name}
    />
    <PropertyField
      label="Địa chỉ"
      name="address"
      value={values.address ?? ''}
      maxLength={500}
      onChange={(event) =>
        setValues({ ...values, address: event.target.value })
      }
      error={errors.address}
    />
    <PropertyField
      label="Mô tả"
      name="description"
      value={values.description ?? ''}
      maxLength={2000}
      onChange={(event) =>
        setValues({ ...values, description: event.target.value })
      }
      error={errors.description}
    />
  </>
);

export const PropertyCreate = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const guard = useOptionalUnsavedChanges();
  const command = usePropertyCommand(true);
  const { actor } = useSession();
  const permitted = Boolean(
    actor?.isActive &&
      actor.hasGlobalPropertyAccess &&
      actor.globalCapabilities.includes('property.create'),
  );
  const [values, setValues] = React.useState(empty);
  const [created, setCreated] = React.useState<Property | null>(null);
  const changes = useFormChanges({ values, initialValues: empty, project });
  useDirtyForm(!created && changes.changed, command.busy);
  const back = propertyReturnHref(location.search);
  const leave = (path: string) =>
    guard ? guard.approved(() => navigate(path)) : navigate(path);
  if (!permitted && !changes.changed && !created)
    return (
      <PageShell
        title="Tạo khu trọ"
        contentWidth="narrow"
        actions={[backToListAction(back)]}
      >
        <ForbiddenState description="Không có quyền tạo khu trọ." />
      </PageShell>
    );
  return (
    <PageShell
      title="Tạo khu trọ"
      contentWidth="narrow"
      headingPresentation="compact"
      breadcrumbs={[
        { label: 'Khu trọ và phòng', href: back },
        { label: 'Tạo khu trọ' },
      ]}
      actions={[backToListAction(back)]}
    >
      <form
        aria-label="Tạo khu trọ"
        noValidate
        className="space-y-4"
        onSubmit={async (event) => {
          event.preventDefault();
          if (command.busy || command.blocked || created || !permitted) return;
          const input = command.validate(propertyCreateSchema, values);
          if (!input) return;
          const result = await command.run(() => propertiesApi.create(input));
          if (!result) return;
          command.accept(result);
          setCreated(result);
          changes.acceptCommitted(result);
          if (await command.finish()) leave(propertyHref(result.id, back));
        }}
      >
        <fieldset
          disabled={command.busy || Boolean(created)}
          className="space-y-4"
        >
          <PropertyFields
            values={values}
            setValues={setValues}
            errors={command.errors}
            create
          />
        </fieldset>
        {!permitted && (
          <p role="alert">
            Quyền tạo khu trọ đã thay đổi. Bản nháp vẫn được giữ.
          </p>
        )}
        {command.error && (
          <div role="alert" className="space-y-3">
            <p>
              {command.error.kind === 'unexpected'
                ? 'Chưa xác định kết quả tạo. Kiểm tra danh sách trước khi thử lại.'
                : command.error.title}
            </p>
            {command.blocked && (
              <>
                <Button asChild variant="outline">
                  <Link
                    to={`/app/properties?${new URLSearchParams({ q: values.code.trim() })}`}
                  >
                    Kiểm tra danh sách khu trọ
                  </Link>
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => command.setError(null)}
                >
                  Đã kiểm tra, cho phép thử lại
                </Button>
              </>
            )}
          </div>
        )}
        {created && command.refreshFailed && (
          <div role="status" className="space-y-3">
            <p>Đã tạo khu trọ. Chưa tải lại được dữ liệu.</p>
            <Button
              type="button"
              onClick={() => leave(propertyHref(created.id, back))}
            >
              Mở khu trọ đã tạo
            </Button>
          </div>
        )}
        <FormActionBar
          pending={command.busy}
          disabledReason={
            command.blocked || created || !permitted
              ? 'Cần kiểm tra lại dữ liệu trước khi tiếp tục.'
              : undefined
          }
          submitLabel="Tạo khu trọ"
          onCancel={() =>
            guard ? guard.requestAction(() => navigate(back)) : navigate(back)
          }
        />
      </form>
    </PageShell>
  );
};

export const PropertyDialog = ({
  initial,
  mode,
  close,
  committed,
  restoreFocus,
}: {
  initial: Property;
  mode: 'edit' | 'lifecycle';
  close: () => void;
  committed: (next: Property) => void;
  restoreFocus: () => void;
}) => {
  const { actor } = useSession();
  const context = usePropertyContext();
  const guard = useOptionalUnsavedChanges();
  const command = usePropertyCommand(mode === 'lifecycle');
  const [snapshot, setSnapshot] = React.useState(initial);
  const [values, setValues] = React.useState<PropertyCreateInput>(initial);
  const [reason, setReason] = React.useState('');
  const [confirmed, setConfirmed] = React.useState(false);
  const changes = useFormChanges({ values, initialValues: initial, project });
  const dirty = changes.changed || Boolean(reason) || confirmed;
  const stale = context.property?.version !== snapshot.version;
  const permitted =
    mode === 'lifecycle'
      ? Boolean(
          actor?.hasGlobalPropertyAccess &&
            actor.globalCapabilities.includes('property.create'),
        )
      : context.can('property.manage');
  useDirtyForm(dirty, command.busy);
  const requestClose = () => {
    if (command.busy) return;
    if (dirty && guard) guard.requestAction(close, { afterDialogClose: true });
    else close();
  };
  const title =
    mode === 'edit'
      ? 'Chỉnh sửa khu trọ'
      : snapshot.status === 'active'
        ? 'Ngưng hoạt động khu trọ'
        : 'Kích hoạt lại khu trọ';
  const reload = () => {
    const perform = async () => {
      try {
        const next = await getProperty(snapshot.id);
        command.accept(next);
        setSnapshot(next);
        setValues(next);
        changes.acceptReload(next);
        setReason('');
        setConfirmed(false);
        command.setError(null);
        command.setErrors({});
        await context.revalidate();
      } catch (cause) {
        command.fail(cause);
      }
    };
    if (guard) guard.requestAction(() => void perform());
    else void perform();
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) requestClose();
      }}
    >
      <DialogContent
        closeDisabled={command.busy}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          restoreFocus();
        }}
        onPointerDownOutside={(event) => event.preventDefault()}
        onEscapeKeyDown={(event) => {
          event.preventDefault();
          requestClose();
        }}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {snapshot.code} · {snapshot.name}
            {mode === 'lifecycle'
              ? ' · Thao tác này không tự thay đổi tòa nhà, tầng hoặc phân quyền.'
              : ' · Mã khu trọ được giữ nguyên.'}
          </DialogDescription>
        </DialogHeader>
        <form
          aria-label={title}
          noValidate
          className="space-y-4"
          onSubmit={async (event) => {
            event.preventDefault();
            if (command.busy || command.blocked || stale || !permitted) return;
            if (mode === 'edit' && !changes.changed) return;
            const input = command.validate(
              mode === 'edit' ? propertyUpdateSchema : hierarchyLifecycleSchema,
              mode === 'edit'
                ? { ...values, version: snapshot.version }
                : { reason, version: snapshot.version },
            );
            if (!input) return;
            if (mode === 'lifecycle' && !confirmed) {
              command.setErrors({
                confirmation: 'Xác nhận thao tác trước khi tiếp tục.',
              });
              return;
            }
            const result = await command.run(() =>
              mode === 'edit'
                ? propertiesApi.update(
                    snapshot.id,
                    propertyUpdateSchema.parse(input),
                  )
                : propertiesApi.lifecycle(
                    snapshot.id,
                    snapshot.status === 'active' ? 'deactivate' : 'reactivate',
                    hierarchyLifecycleSchema.parse(input),
                  ),
            );
            if (!result) return;
            const next = { ...snapshot, ...result };
            command.accept(next);
            committed(next);
            setSnapshot(next);
            setValues(next);
            changes.acceptCommitted(next);
            setReason('');
            setConfirmed(false);
            if (await command.finish()) close();
          }}
        >
          <fieldset disabled={command.busy} className="space-y-4">
            {mode === 'edit' ? (
              <PropertyFields
                values={values}
                setValues={setValues}
                errors={command.errors}
                create={false}
              />
            ) : (
              <>
                <p className="text-sm">
                  Ngưng hoạt động yêu cầu không còn tòa nhà hoặc tầng đang hoạt
                  động. Kiểm tra và xử lý từng cấp; không tự ngưng toàn bộ cấu
                  trúc.
                </p>
                <PropertyField
                  label="Lý do"
                  name="reason"
                  maxLength={500}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  error={command.errors.reason}
                />
                <label
                  className="flex min-h-11 items-center gap-3 text-sm"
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
                  Tôi xác nhận thao tác với khu trọ này.
                </label>
                <FieldError
                  id="error-confirmation"
                  message={command.errors.confirmation}
                />
              </>
            )}
          </fieldset>
          {(stale || command.error || command.refreshFailed || !permitted) && (
            <div
              role="region"
              aria-label="Khôi phục khu trọ"
              className="space-y-3 rounded-control border p-3"
            >
              <p>
                {command.refreshFailed
                  ? 'Đã lưu thay đổi. Chưa tải lại được dữ liệu.'
                  : !permitted
                    ? 'Quyền thực hiện đã thay đổi. Bản nháp vẫn được giữ.'
                    : command.error?.kind === 'lifecycle-conflict'
                      ? 'Không thể chuyển trạng thái. Kiểm tra cấu trúc đang hoạt động và tải lại.'
                      : 'Bản nháp vẫn được giữ. Tải lại dữ liệu trước khi tiếp tục.'}
              </p>
              <Button
                type="button"
                variant="outline"
                disabled={command.busy}
                onClick={reload}
              >
                Tải lại khu trọ
              </Button>
              {command.error?.kind === 'lifecycle-conflict' && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={requestClose}
                >
                  Xem danh sách tòa nhà
                </Button>
              )}
              {command.refreshFailed && (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={command.isRecovering}
                  onClick={() => void command.recover()}
                >
                  Thử tải lại dữ liệu
                </Button>
              )}
            </div>
          )}
          <FormActionBar
            pending={command.busy}
            unchanged={mode === 'edit' && !changes.changed}
            disabledReason={
              command.blocked || stale || !permitted
                ? 'Cần tải lại dữ liệu và quyền thực hiện.'
                : undefined
            }
            submitLabel={mode === 'edit' ? 'Lưu thay đổi' : 'Xác nhận'}
            onCancel={requestClose}
          />
        </form>
      </DialogContent>
    </Dialog>
  );
};
