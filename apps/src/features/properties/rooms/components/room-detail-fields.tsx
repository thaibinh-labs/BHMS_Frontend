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
import { useTranslate } from '@/lib/i18n/instance';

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
  const t = useTranslate();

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
      money={name === 'currentRentalAmount'}
      value={values[name]}
      error={command.errors[name]}
      onChange={(event) => setValues({ ...values, [name]: event.target.value })}
      onValueChange={(digits) => setValues({ ...values, [name]: digits })}
    />
  );

  return (
    <>
      {input('code', t('properties:roomCode'), mode !== 'create')}
      {input('typeLabel', t('common:roomType'))}
      {input('area', t('properties:areaM'))}
      {input('currentRentalAmount', t('properties:currentRentVND'))}
      {input('capacity', t('common:capacity'))}
      {mode === 'create' ? (
        <RoomChoice
          label={t('properties:initialStatus')}
          value={values.status}
          onChange={(value) =>
            setValues({
              ...values,
              status: value === 'inactive' ? 'inactive' : 'available',
            })
          }
          options={[
            { value: 'available', label: t('common:availableToRent') },
            { value: 'inactive', label: t('common:inactive') },
          ]}
          disabled={busy || committed}
          error={command.errors.status}
        />
      ) : (
        snapshot && (
          <div className="space-y-2">
            <p className="text-sm font-medium">{t('common:status')}</p>
            <RoomStatus status={snapshot.status} />
          </div>
        )
      )}
      <fieldset className="space-y-2 sm:col-span-2">
        <legend className="text-sm font-medium">
          {t('properties:roomLocation')}
        </legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {(
            [
              [
                'independent',
                t('properties:independentRoom'),
                t('properties:directlyUnderThePropertyWithoutABuildingOrFloor'),
              ],
              [
                'building',
                t('properties:roomInBuilding'),
                t('properties:aBuildingAndFloorMustBeSelected'),
              ],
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
                  {t('properties:thisBuildingHasNoActiveFloorsAddOrActivateA')}
                </p>
              )}
              {createdFloor?.buildingId === values.buildingId && (
                <p role="status">
                  {t('properties:floorCreatedValue', { v0: createdFloor.code })}
                </p>
              )}
              {mode !== 'create' &&
                context.can('property.manage') &&
                context.property?.status === 'active' &&
                building.data?.status === 'active' &&
                !building.isError && (
                  <Button
                    action="add"
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      onCreateFloor();
                    }}
                  >
                    {t('properties:addAFloorToThisBuilding')}
                  </Button>
                )}
            </div>
          )}
        </>
      )}
      <p className="text-sm text-muted-foreground sm:col-span-2">
        {t('properties:theLocationMustBeActiveToSaveChooseAnotherLocation')}
      </p>
      <p className="text-sm sm:col-span-2">
        {t('properties:rentIsASuggestedPriceForNewContractsExistingContracts')}
      </p>
    </>
  );
};
