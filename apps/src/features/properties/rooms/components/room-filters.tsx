import { FilterX, X } from 'lucide-react';
import * as React from 'react';

import { ContentActionBar } from '@/components/layouts';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { InputField } from '@/components/ui/form/input-field';
import type {
  RoomFilterKey,
  RoomListScope,
} from '@/features/properties/navigation/room-list-scope';
import { roomStatuses } from '@/features/properties/rooms/components/room-presentation';
import type { useRoomFilters } from '@/features/properties/rooms/hooks/use-room-filters';
import {
  RoomChoice,
  RoomLocationFields,
} from '@/features/properties/shared/components/room-controls';
import type { useRoomLocations } from '@/features/properties/shared/hooks/use-room-locations';
import { useTranslate } from '@/lib/i18n/instance';

export const RoomFilters = ({
  scope,
  filters,
  locations,
}: {
  scope: RoomListScope;
  filters: ReturnType<typeof useRoomFilters>;
  locations: ReturnType<typeof useRoomLocations>;
}) => {
  const t = useTranslate();

  const independentId = React.useId();
  const root = React.useRef<HTMLDivElement>(null);
  const pendingFocus = React.useRef<number | null>(null);

  const input = filters.input;
  const chips: {
    key: RoomFilterKey;
    label: string;
  }[] = [];
  if (input.search)
    chips.push({
      key: 'search',
      label: t('properties:roomCodeValue', { v0: input.search }),
    });
  if (input.status)
    chips.push({ key: 'status', label: roomStatuses(t)[input.status] });
  if (input.typeLabel)
    chips.push({
      key: 'typeLabel',
      label: t('properties:typeValue', { v0: input.typeLabel }),
    });
  if (input.availableOnly)
    chips.push({
      key: 'availableOnly',
      label: t('properties:availableRoomsOnly'),
    });
  if (input.independentOnly)
    chips.push({
      key: 'independentOnly',
      label: t('properties:independentRoomsOnly'),
    });
  if (scope.kind === 'property' && input.buildingId)
    chips.push({
      key: 'buildingId',
      label: t('properties:buildingValue', {
        v0: locations.building.data?.name ?? input.buildingId,
      }),
    });
  if (scope.kind !== 'floor' && input.floorId)
    chips.push({
      key: 'floorId',
      label: t('properties:floorValue', {
        v0: locations.floor.data?.name ?? input.floorId,
      }),
    });

  React.useLayoutEffect(() => {
    if (pendingFocus.current === null) return;
    const buttons =
      root.current?.querySelectorAll<HTMLButtonElement>('[data-room-chip]');
    const next = buttons?.[Math.min(pendingFocus.current, buttons.length - 1)];
    (
      next ?? root.current?.querySelector<HTMLElement>('input[name="roomQ"]')
    )?.focus();
    pendingFocus.current = null;
  }, [input]);

  return (
    <div ref={root} data-room-filters className="space-y-3">
      <ContentActionBar
        label={t('properties:roomFilters')}
        controls={
          <div className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)]">
            <InputField
              name="roomQ"
              type="search"
              label={t('properties:searchRoomCodes')}
              value={filters.draft.search}
              maxLength={100}
              reserveErrorSpace={false}
              onChange={(e) => filters.changeText('search', e.target.value)}
              onCompositionStart={filters.compositionStart}
              onCompositionEnd={(e) =>
                filters.compositionEnd('search', e.currentTarget.value)
              }
            />
            <InputField
              name="roomTypeLabel"
              label={t('common:roomType')}
              value={filters.draft.typeLabel}
              maxLength={100}
              reserveErrorSpace={false}
              onChange={(e) => filters.changeText('typeLabel', e.target.value)}
              onCompositionStart={filters.compositionStart}
              onCompositionEnd={(e) =>
                filters.compositionEnd('typeLabel', e.currentTarget.value)
              }
            />
            <RoomChoice
              reserveErrorSpace={false}
              label={t('properties:roomStatus')}
              value={input.status ?? 'all'}
              onChange={(value) =>
                filters.update('status', value === 'all' ? '' : value)
              }
              options={[
                { value: 'all', label: t('common:allStatuses') },
                ...Object.entries(roomStatuses(t)).map(([value, label]) => ({
                  value,
                  label,
                })),
              ]}
            />
            <RoomLocationFields
              reserveErrorSpace={false}
              {...locations}
              buildingId={input.buildingId ?? ''}
              floorId={input.floorId ?? ''}
              showBuilding={scope.kind === 'property'}
              showFloor={scope.kind !== 'floor'}
              onBuildingChange={(value) => filters.update('buildingId', value)}
              onFloorChange={(value) => filters.update('floorId', value)}
            />
          </div>
        }
      />
      {scope.kind === 'property' && (
        <label
          htmlFor={independentId}
          className="flex min-h-11 cursor-pointer items-center gap-3 text-sm"
        >
          <Checkbox
            id={independentId}
            checked={input.independentOnly ?? false}
            onCheckedChange={(checked) =>
              filters.update('independentOnly', checked === true ? 'true' : '')
            }
          />
          {t('properties:independentRoomsOnly')}
        </label>
      )}
      {filters.valid && chips.length > 0 && (
        <div
          role="group"
          aria-label={t('properties:appliedRoomCriteria')}
          className="flex flex-wrap items-center gap-2"
        >
          {chips.map((chip, index) => (
            <Button
              key={chip.key}
              data-room-chip
              variant="secondary"
              className="min-h-11 w-auto max-w-full flex-none whitespace-normal text-left"
              aria-label={t('properties:removeValue', { v0: chip.label })}
              onClick={() => {
                if (chips.length === 1)
                  root.current
                    ?.querySelector<HTMLElement>('input[name="roomQ"]')
                    ?.focus();
                else pendingFocus.current = index;
                filters.update(chip.key, '');
              }}
            >
              <span className="min-w-0 break-words">{chip.label}</span>
              <X aria-hidden="true" className="size-4 shrink-0" />
            </Button>
          ))}
          <Button
            variant="link"
            className="min-h-11 w-auto flex-none px-1"
            onClick={() => {
              root.current
                ?.querySelector<HTMLElement>('input[name="roomQ"]')
                ?.focus();
              filters.resetAll();
            }}
          >
            <FilterX aria-hidden="true" className="size-4" />
            {t('properties:clearAll')}
          </Button>
        </div>
      )}
      {!filters.valid && (
        <Button
          action="clearFilters"
          variant="secondary"
          onClick={filters.recover}
        >
          {t('properties:clearInvalidRoomFilters')}
        </Button>
      )}
    </div>
  );
};
