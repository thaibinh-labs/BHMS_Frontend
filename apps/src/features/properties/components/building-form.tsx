import { Check, Plus, Save } from 'lucide-react';

import {
  FormActionBar,
  PageShell,
  backToListAction,
} from '@/components/layouts';
import { QueryState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/form/field-error';
import { InputField as PropertyField } from '@/components/ui/form/input-field';
import { usePropertyContext } from '@/lib/property-context';

import type { Building } from '../api/hierarchy-contracts';
import { useBuildingForm } from '../hooks/use-building-form';
import { propertyHref } from '../lib/property-navigation';

import {
  HierarchyFormBody,
  HierarchyFormDialog,
  HierarchyFormFooter,
  hierarchyFormClass,
} from './hierarchy-form-dialog';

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
  const {
    values,
    setValues,
    reason,
    setReason,
    confirmed,
    setConfirmed,
    created,
    changes,
    busy,
    allowed,
    stale,
    title,
    leave,
    reload,
    recover,
    inspectStructure,
    openCreated,
    cancel,
    command,
    submit,
  } = useBuildingForm({ propertyId, initial, mode, close });
  const form = (
    <form
      noValidate
      aria-label={title}
      className={hierarchyFormClass(Boolean(close))}
      onSubmit={submit}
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
              onClick={inspectStructure}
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
              <Button type="button" disabled={busy} onClick={openCreated}>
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
          submitIcon={
            mode === 'create' ? (
              <Plus aria-hidden="true" className="size-4" />
            ) : mode === 'edit' ? (
              <Save aria-hidden="true" className="size-4" />
            ) : (
              <Check aria-hidden="true" className="size-4" />
            )
          }
          onCancel={cancel}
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
