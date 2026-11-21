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
import { useTranslate } from '@/lib/i18n/instance';

import type { LocationSelectorModel } from '../lib/control-models';

export const RoomChoice = ({
  label,
  value,
  onChange,
  options,
  disabled,
  error,
  reserveErrorSpace = true,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly {
    value: string;
    label: string;
  }[];
  disabled?: boolean;
  error?: string;
  reserveErrorSpace?: boolean;
}) => {
  const id = React.useId();

  return (
    <div className="grid min-w-0 content-start gap-2">
      <label htmlFor={id} className="text-body font-medium">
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
      {(reserveErrorSpace || error) && (
        <FieldError id={`${id}-error`} message={error} />
      )}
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
  reserveErrorSpace = true,
}: {
  buildings: LocationSelectorModel;
  floors: LocationSelectorModel;
} & {
  buildingId: string;
  floorId: string;
  onBuildingChange: (value: string) => void;
  onFloorChange: (value: string) => void;
  showBuilding?: boolean;
  showFloor?: boolean;
  editable?: boolean;
  disabled?: boolean;
  errors?: Record<string, string>;
  reserveErrorSpace?: boolean;
}) => {
  const t = useTranslate();

  const buildingOptions = (buildings.data ?? [])
    .filter((b) => !editable || b.status === 'active' || b.id === buildingId)
    .map((b) => ({
      value: b.id,
      label: `${b.code} · ${b.name}${b.status === 'inactive' ? t('common:inactive2') : ''}`,
      disabled: editable && b.status !== 'active',
    }));
  const floorOptions = (floors.data ?? [])
    .filter((f) => !editable || f.status === 'active' || f.id === floorId)
    .map((f) => ({
      value: f.id,
      label: `${f.code} · ${f.name}${f.status === 'inactive' ? t('common:inactive2') : ''}`,
      disabled: editable && f.status !== 'active',
    }));
  if (buildingId && !buildingOptions.some((item) => item.value === buildingId))
    buildingOptions.push({
      value: buildingId,
      label: t('properties:selectedBuildingNameNotLoaded'),
      disabled: editable,
    });
  if (floorId && !floorOptions.some((item) => item.value === floorId))
    floorOptions.push({
      value: floorId,
      label: t('properties:selectedFloorNameNotLoaded'),
      disabled: editable,
    });

  return (
    <>
      {showBuilding && (
        <SearchableSelect
          id={editable ? 'field-buildingId' : undefined}
          mode="single"
          reserveErrorSpace={reserveErrorSpace}
          label={t('common:building')}
          value={buildingId || null}
          options={[
            {
              value: '',
              label: editable
                ? t('properties:selectBuilding')
                : t('properties:allBuildings'),
            },
            ...buildingOptions,
          ]}
          onValueChange={(value) => onBuildingChange(value ?? '')}
          disabled={disabled}
          placeholder={
            editable
              ? t('properties:selectBuilding')
              : t('properties:allBuildings')
          }
          loading={buildings.isPending}
          remote={buildings.remote}
          loadError={
            buildings.isError
              ? t('properties:couldNotLoadBuildings')
              : undefined
          }
          onRetry={() => void buildings.refetch()}
          error={errors.buildingId}
        />
      )}
      {showFloor && (
        <SearchableSelect
          id={editable ? 'field-floorId' : undefined}
          key={buildingId}
          mode="single"
          reserveErrorSpace={reserveErrorSpace}
          label={t('common:floor')}
          value={floorId || null}
          options={[
            {
              value: '',
              label: editable
                ? t('properties:selectFloor')
                : t('properties:allFloors'),
            },
            ...floorOptions,
          ]}
          onValueChange={(value) => onFloorChange(value ?? '')}
          disabled={disabled || !buildingId}
          placeholder={
            editable ? t('properties:selectFloor') : t('properties:allFloors')
          }
          loading={Boolean(buildingId) && floors.isPending}
          remote={floors.remote}
          loadError={
            buildingId && floors.isError
              ? t('properties:couldNotLoadFloors')
              : undefined
          }
          onRetry={() => void floors.refetch()}
          error={errors.floorId}
        />
      )}
    </>
  );
};
