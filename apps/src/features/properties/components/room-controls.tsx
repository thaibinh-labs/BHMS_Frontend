import * as React from 'react';

import { FieldError } from '@/components/ui/form/field-error';
import { SearchableSelect } from '@/components/ui/searchable-select';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import type { useRoomLocations } from '../hooks/use-room-locations';

export const RoomChoice = ({
  label,
  value,
  onChange,
  options,
  disabled,
  error,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly { value: string; label: string }[];
  disabled?: boolean;
  error?: string;
}) => {
  const id = React.useId();
  return (
    <div className="grid min-w-0 content-start gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger
          id={id}
          className="min-h-11"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
};

export const RoomLocationFields = ({
  buildings,
  floors,
  buildingId,
  floorId,
  onBuildingChange,
  onFloorChange,
  showBuilding = true,
  showFloor = true,
  editable = false,
  disabled = false,
  errors = {},
}: ReturnType<typeof useRoomLocations> & {
  buildingId: string;
  floorId: string;
  onBuildingChange: (value: string) => void;
  onFloorChange: (value: string) => void;
  showBuilding?: boolean;
  showFloor?: boolean;
  editable?: boolean;
  disabled?: boolean;
  errors?: Record<string, string>;
}) => {
  const buildingOptions = (buildings.data ?? [])
    .filter((b) => !editable || b.status === 'active' || b.id === buildingId)
    .map((b) => ({
      value: b.id,
      label: `${b.code} · ${b.name}${b.status === 'inactive' ? ' (ngưng hoạt động)' : ''}`,
      disabled: editable && b.status !== 'active',
    }));
  const floorOptions = (floors.data ?? [])
    .filter((f) => !editable || f.status === 'active' || f.id === floorId)
    .map((f) => ({
      value: f.id,
      label: `${f.code} · ${f.name}${f.status === 'inactive' ? ' (ngưng hoạt động)' : ''}`,
      disabled: editable && f.status !== 'active',
    }));
  if (buildingId && !buildingOptions.some((item) => item.value === buildingId))
    buildingOptions.push({
      value: buildingId,
      label: 'Tòa nhà đã chọn (chưa tải được tên)',
      disabled: editable,
    });
  if (floorId && !floorOptions.some((item) => item.value === floorId))
    floorOptions.push({
      value: floorId,
      label: 'Tầng đã chọn (chưa tải được tên)',
      disabled: editable,
    });
  return (
    <>
      {showBuilding && (
        <SearchableSelect
          mode="single"
          label="Tòa nhà"
          value={buildingId || null}
          options={[
            { value: '', label: editable ? 'Không chọn' : 'Tất cả tòa nhà' },
            ...buildingOptions,
          ]}
          onValueChange={(value) => onBuildingChange(value ?? '')}
          disabled={disabled}
          placeholder={editable ? 'Không chọn' : 'Tất cả tòa nhà'}
          loading={buildings.isPending}
          loadError={buildings.isError ? 'Không thể tải tòa nhà.' : undefined}
          onRetry={() => void buildings.refetch()}
          error={errors.buildingId}
        />
      )}
      {showFloor && (
        <SearchableSelect
          mode="single"
          label="Tầng"
          value={floorId || null}
          options={[
            { value: '', label: editable ? 'Không chọn' : 'Tất cả tầng' },
            ...floorOptions,
          ]}
          onValueChange={(value) => onFloorChange(value ?? '')}
          disabled={disabled || !buildingId}
          placeholder={editable ? 'Không chọn' : 'Tất cả tầng'}
          loading={Boolean(buildingId) && floors.isPending}
          loadError={
            buildingId && floors.isError ? 'Không thể tải tầng.' : undefined
          }
          onRetry={() => void floors.refetch()}
          error={errors.floorId}
        />
      )}
    </>
  );
};
