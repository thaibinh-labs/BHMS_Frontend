import { Check, Plus, Save } from 'lucide-react';

import { FormActionBar } from '@/components/layouts';
import { Checkbox } from '@/components/ui/checkbox';
import { FieldError } from '@/components/ui/form/field-error';
import { InputField } from '@/components/ui/form/input-field';

import { useRoomForm, type RoomFormProps } from '../hooks/use-room-form';

import {
  HierarchyFormBody,
  HierarchyFormDialog,
  HierarchyFormFooter,
  hierarchyFormClass,
} from './hierarchy-form-dialog';
import { RoomChoice, RoomLocationFields } from './room-controls';
import { RoomStatus } from './room-presentation';
export const RoomForm = (props: RoomFormProps) => {
  const { mode, close } = props;
  const {
    context,
    values,
    setValues,
    reason,
    setReason,
    confirmed,
    setConfirmed,
    created,
    changes,
    busy,
    stale,
    title,
    leave,
    submit,
    command,
    committed,
    snapshot,
    buildings,
    floors,
  } = useRoomForm(props);
  const input = (
    name: 'code' | 'typeLabel' | 'area' | 'currentRentalAmount' | 'capacity',
    label: string,
    readOnly = false,
  ) => (
    <InputField
      name={name}
      label={label}
      readOnly={readOnly}
      value={values[name]}
      error={command.errors[name]}
      onChange={(event) => setValues({ ...values, [name]: event.target.value })}
    />
  );
  const form = (
    <form
      noValidate
      aria-label={title}
      className={hierarchyFormClass(Boolean(close))}
      onSubmit={(event) => void submit(event)}
    >
      <HierarchyFormBody modal={Boolean(close)}>
        <fieldset
          disabled={busy || committed || Boolean(created)}
          className="grid gap-4 sm:grid-cols-2"
        >
          {mode === 'lifecycle' ? (
            <>
              <p className="sm:col-span-2">
                Xác nhận thay đổi trạng thái phòng {snapshot?.code}.
              </p>
              <InputField
                name="reason"
                label="Lý do"
                value={reason}
                error={command.errors.reason}
                maxLength={500}
                onChange={(e) => setReason(e.target.value)}
              />
              <div>
                <label
                  htmlFor="field-confirmation"
                  className="flex min-h-11 cursor-pointer items-center gap-3"
                >
                  <Checkbox
                    id="field-confirmation"
                    checked={confirmed}
                    disabled={busy || committed}
                    onCheckedChange={(checked) =>
                      setConfirmed(checked === true)
                    }
                    aria-invalid={Boolean(command.errors.confirmation)}
                    aria-describedby={
                      command.errors.confirmation
                        ? 'error-confirmation'
                        : undefined
                    }
                  />
                  Tôi xác nhận thao tác.
                </label>
                <FieldError
                  id="error-confirmation"
                  message={command.errors.confirmation}
                />
              </div>
            </>
          ) : (
            <>
              {input('code', 'Mã phòng', mode !== 'create')}
              {input('typeLabel', 'Loại phòng')}
              {input('area', 'Diện tích (m²)')}
              {input('currentRentalAmount', 'Giá thuê hiện tại (VND)')}
              {input('capacity', 'Sức chứa')}
              <RoomLocationFields
                buildings={buildings}
                floors={floors}
                buildingId={values.buildingId}
                floorId={values.floorId}
                editable
                disabled={busy || committed}
                errors={command.errors}
                onBuildingChange={(buildingId) =>
                  setValues({ ...values, buildingId, floorId: '' })
                }
                onFloorChange={(floorId) => setValues({ ...values, floorId })}
              />
              {mode === 'create' ? (
                <RoomChoice
                  label="Trạng thái ban đầu"
                  value={values.status}
                  onChange={(value) =>
                    setValues({
                      ...values,
                      status: value === 'inactive' ? 'inactive' : 'available',
                    })
                  }
                  options={[
                    { value: 'available', label: 'Sẵn sàng cho thuê' },
                    { value: 'inactive', label: 'Ngưng hoạt động' },
                  ]}
                  disabled={busy || committed}
                  error={command.errors.status}
                />
              ) : (
                snapshot && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Trạng thái</p>
                    <RoomStatus status={snapshot.status} />
                  </div>
                )
              )}
              <p className="text-sm text-muted-foreground sm:col-span-2">
                Vị trí phải đang hoạt động để lưu. Chọn vị trí khác hoặc kích
                hoạt lại vị trí hiện tại trước.
              </p>
              <p className="text-sm sm:col-span-2">
                Giá thuê là giá đề xuất cho hợp đồng mới; hợp đồng hiện tại
                không thay đổi.
              </p>
            </>
          )}
        </fieldset>
      </HierarchyFormBody>
      <HierarchyFormFooter modal={Boolean(close)}>
        <FormActionBar
          submitIcon={
            mode === 'create' ? (
              <Plus aria-hidden="true" />
            ) : mode === 'edit' ? (
              <Save aria-hidden="true" />
            ) : (
              <Check aria-hidden="true" />
            )
          }
          pending={busy}
          unchanged={mode === 'edit' && !changes.changed}
          disabledReason={
            command.blocked ||
            stale ||
            Boolean(created) ||
            committed ||
            !context.can('property.manage')
              ? 'Cần kiểm tra lại dữ liệu và quyền thực hiện.'
              : undefined
          }
          submitLabel={
            mode === 'create'
              ? 'Tạo phòng'
              : mode === 'edit'
                ? 'Lưu thay đổi'
                : 'Xác nhận'
          }
          onCancel={leave}
        />
      </HierarchyFormFooter>
    </form>
  );
  return close ? (
    <HierarchyFormDialog
      title={title}
      busy={busy}
      close={leave}
      restoreFocus={props.restoreFocus}
    >
      {form}
    </HierarchyFormDialog>
  ) : (
    form
  );
};
