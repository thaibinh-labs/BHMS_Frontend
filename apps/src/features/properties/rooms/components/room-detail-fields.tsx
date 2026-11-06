import * as React from 'react';

import { Button } from '@/components/ui/button';
import { InputField } from '@/components/ui/form/input-field';
import type { Floor } from '@/features/properties/api/hierarchy-contracts';
import { RoomStatus } from '@/features/properties/rooms/components/room-presentation';
import {
  useRoomForm,
  type RoomFormProps,
} from '@/features/properties/rooms/hooks/use-room-form';
import {
  RoomChoice,
  RoomLocationFields,
} from '@/features/properties/shared/components/room-controls';

export const RoomDetailFields = ({
  props,
  controller,
  createdFloor,
  onCreateFloor,
}: {
  props: RoomFormProps;
  controller: ReturnType<typeof useRoomForm>;
  createdFloor?: Floor;
  onCreateFloor: () => void;
}) => {
  const { mode } = props;
  const locationId = React.useId();
  const {
    context,
    values,
    setValues,
    busy,
    command,
    committed,
    snapshot,
    buildings,
    floors,
    building,
    changeLocationMode,
    changeBuilding,
    changeFloor,
  } = controller;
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

  return (
    <>
      {input('code', 'Mã phòng', mode !== 'create')}
      {input('typeLabel', 'Loại phòng')}
      {input('area', 'Diện tích (m²)')}
      {input('currentRentalAmount', 'Giá thuê hiện tại (VND)')}
      {input('capacity', 'Sức chứa')}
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
      <fieldset className="space-y-2 sm:col-span-2">
        <legend className="text-sm font-medium">Vị trí phòng</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {(
            [
              [
                'independent',
                'Phòng độc lập',
                'Trực thuộc khu trọ, không thuộc tòa nhà hoặc tầng.',
              ],
              ['building', 'Phòng thuộc tòa nhà', 'Phải chọn tòa nhà và tầng.'],
            ] as const
          ).map(([value, label, description]) => (
            <label
              htmlFor={`${locationId}-${value}`}
              key={value}
              className="flex min-h-11 cursor-pointer items-start gap-3 rounded-control border p-3 has-[:checked]:border-primary has-[:checked]:bg-accent"
            >
              <input
                id={`${locationId}-${value}`}
                type="radio"
                className="mt-1 accent-primary"
                name={`${locationId}-locationMode`}
                value={value}
                checked={values.locationMode === value}
                onChange={() => changeLocationMode(value)}
              />
              <span className="text-sm font-medium">
                {label}
                <span className="block font-normal text-muted-foreground">
                  {description}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {values.locationMode === 'building' && (
        <>
          <RoomLocationFields
            buildings={buildings}
            floors={{
              ...floors,
              data:
                createdFloor?.buildingId === values.buildingId
                  ? [
                      createdFloor,
                      ...floors.data.filter(
                        (floor) => floor.id !== createdFloor.id,
                      ),
                    ]
                  : floors.data,
            }}
            buildingId={values.buildingId}
            floorId={values.floorId}
            editable
            disabled={busy || committed}
            errors={command.errors}
            onBuildingChange={changeBuilding}
            onFloorChange={changeFloor}
          />
          {values.buildingId && (
            <div className="space-y-2 text-sm sm:col-span-2">
              {floors.unfiltered && floors.totalCount === 0 && (
                <p>
                  Tòa nhà chưa có tầng đang hoạt động. Thêm hoặc kích hoạt tầng
                  trước khi tạo phòng.
                </p>
              )}
              {createdFloor?.buildingId === values.buildingId && (
                <p role="status">
                  Đã tạo tầng {createdFloor.code}. Hãy chọn tầng để tiếp tục.
                </p>
              )}
              {mode !== 'create' &&
                context.can('property.manage') &&
                context.property?.status === 'active' &&
                building.data?.status === 'active' &&
                !building.isError && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      onCreateFloor();
                    }}
                  >
                    Thêm tầng cho tòa nhà này
                  </Button>
                )}
            </div>
          )}
        </>
      )}
      <p className="text-sm text-muted-foreground sm:col-span-2">
        Vị trí phải đang hoạt động để lưu. Chọn vị trí khác hoặc kích hoạt lại
        vị trí hiện tại trước.
      </p>
      <p className="text-sm sm:col-span-2">
        Giá thuê là giá đề xuất cho hợp đồng mới; hợp đồng hiện tại không thay
        đổi.
      </p>
    </>
  );
};
