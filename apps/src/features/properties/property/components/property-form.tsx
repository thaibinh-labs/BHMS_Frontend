import { Check, Plus, Save } from 'lucide-react';
import * as React from 'react';

import {
  FormActionBar,
  PageShell,
  backToListAction,
} from '@/components/layouts';
import { ForbiddenState } from '@/components/states';
import {
  ConfirmationFieldGroup,
  confirmationFieldsClassName,
  confirmationLabelClassName,
} from '@/components/ui/dialog';
import { FieldError } from '@/components/ui/form/field-error';
import { InputField } from '@/components/ui/form/input-field';
import { type PropertyCreate as PropertyCreateInput } from '@/features/properties/api/hierarchy-contracts';
import type { Property } from '@/features/properties/api/property-contracts';
import {
  HierarchyFormBody,
  HierarchyFormDialog,
  HierarchyFormFooter,
  hierarchyFormClass,
} from '@/features/properties/shared/components/hierarchy-form-dialog';

import { usePropertyCreateForm } from '../hooks/use-property-create-form';
import { usePropertyDialog } from '../hooks/use-property-dialog';

type Errors = Record<string, string>;
const PropertyField = InputField;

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
  <div className="grid gap-4 sm:grid-cols-2">
    <PropertyField
      label="Mã khu trọ"
      name="code"
      value={values.code}
      readOnly={!create}
      maxLength={32}
      onChange={(event) => setValues({ ...values, code: event.target.value })}
      error={errors.code}
    />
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
      fullWidth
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
      fullWidth
      value={values.description ?? ''}
      maxLength={2000}
      onChange={(event) =>
        setValues({ ...values, description: event.target.value })
      }
      error={errors.description}
    />
  </div>
);

export const PropertyCreate = () => <PropertyCreateForm />;

export const PropertyCreateDialog = (props: {
  close: () => void;
  restoreFocus: () => void;
}) => <PropertyCreateForm {...props} />;

const PropertyCreateForm = ({
  close,
  restoreFocus,
}: {
  close?: () => void;
  restoreFocus?: () => void;
}) => {
  const {
    navigate,
    guard,
    command,
    permitted,
    values,
    setValues,
    created,
    changes,
    busy,
    back,
    submit,
  } = usePropertyCreateForm(close);
  if (!close && !permitted && !changes.changed && !created)
    return (
      <PageShell
        breadcrumbCollapse="leading"
        title="Tạo khu trọ"
        contentWidth="narrow"
        actions={[backToListAction(back)]}
      >
        <ForbiddenState description="Không có quyền tạo khu trọ." />
      </PageShell>
    );
  const form = (
    <form
      aria-label="Tạo khu trọ"
      noValidate
      className={hierarchyFormClass(Boolean(close))}
      onSubmit={submit}
    >
      <HierarchyFormBody modal={Boolean(close)}>
        <fieldset disabled={busy || Boolean(created)} className="space-y-4">
          <PropertyFields
            values={values}
            setValues={setValues}
            errors={command.errors}
            create
          />
        </fieldset>
      </HierarchyFormBody>
      <HierarchyFormFooter modal={Boolean(close)}>
        <FormActionBar
          pending={busy}
          disabledReason={
            command.blocked || created || !permitted
              ? 'Cần kiểm tra lại dữ liệu trước khi tiếp tục.'
              : undefined
          }
          submitLabel="Tạo khu trọ"
          submitIcon={<Plus aria-hidden="true" className="size-4" />}
          onCancel={() => {
            if (busy) return;
            if (close) close();
            else if (guard) guard.requestAction(() => navigate(back));
            else navigate(back);
          }}
        />
      </HierarchyFormFooter>
    </form>
  );
  if (close)
    return (
      <HierarchyFormDialog
        title="Tạo khu trọ"
        busy={busy}
        close={close}
        restoreFocus={restoreFocus}
      >
        {form}
      </HierarchyFormDialog>
    );

  return (
    <PageShell
      breadcrumbCollapse="leading"
      title="Tạo khu trọ"
      contentWidth="narrow"
      headingPresentation="compact"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: 'Khu trọ và phòng', href: back },
        { label: 'Tạo khu trọ' },
      ]}
      actions={[backToListAction(back)]}
    >
      {form}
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
  const {
    values,
    setValues,
    reason,
    setReason,
    confirmed,
    setConfirmed,
    busy,
    changes,
    stale,
    permitted,
    requestClose,
    title,
    command,
    submit,
  } = usePropertyDialog({ initial, mode, close, committed });

  return (
    <HierarchyFormDialog
      title={title}
      busy={busy}
      close={requestClose}
      restoreFocus={restoreFocus}
      className={mode === 'lifecycle' ? 'max-w-lg' : undefined}
    >
      <form
        aria-label={title}
        noValidate
        className={hierarchyFormClass(true)}
        onSubmit={submit}
      >
        <HierarchyFormBody modal>
          <fieldset
            disabled={busy}
            className={
              mode === 'lifecycle' ? confirmationFieldsClassName : 'space-y-4'
            }
          >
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
                  Ngưng hoạt động yêu cầu các phòng trực thuộc đã ngưng hoạt
                  động và không còn tòa nhà hoặc tầng đang hoạt động. Xử lý từng
                  cấp từ phòng trở lên.
                </p>
                <PropertyField
                  label="Lý do"
                  name="reason"
                  reserveErrorSpace={false}
                  maxLength={500}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  error={command.errors.reason}
                />
                <ConfirmationFieldGroup>
                  <label
                    className={confirmationLabelClassName}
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
                  {command.errors.confirmation && (
                    <FieldError
                      id="error-confirmation"
                      message={command.errors.confirmation}
                    />
                  )}
                </ConfirmationFieldGroup>
              </>
            )}
          </fieldset>
        </HierarchyFormBody>
        <HierarchyFormFooter modal>
          <FormActionBar
            pending={busy}
            unchanged={mode === 'edit' && !changes.changed}
            disabledReason={
              command.blocked || stale || !permitted
                ? 'Cần tải lại dữ liệu và quyền thực hiện.'
                : undefined
            }
            submitLabel={mode === 'edit' ? 'Lưu thay đổi' : 'Xác nhận'}
            submitIcon={
              mode === 'edit' ? (
                <Save aria-hidden="true" className="size-4" />
              ) : (
                <Check aria-hidden="true" className="size-4" />
              )
            }
            onCancel={requestClose}
          />
        </HierarchyFormFooter>
      </form>
    </HierarchyFormDialog>
  );
};
