import { FilterX } from 'lucide-react';
import * as React from 'react';

import { ContentActionBar } from '@/components/layouts';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { InputField } from '@/components/ui/form/input-field';

import type { useRoomFilters } from '../hooks/use-room-filters';
import { useRoomLocations } from '../hooks/use-room-locations';
import type { RoomListScope } from '../lib/room-list-scope';

import { RoomChoice, RoomLocationFields } from './room-controls';
import { roomStatuses } from './room-presentation';

export const RoomFilters = ({
  scope,
  filters,
}: {
  scope: RoomListScope;
  filters: ReturnType<typeof useRoomFilters>;
}) => {
  const availableId = React.useId();
  const [expanded, setExpanded] = React.useState(false);
  const advancedCount = [
    filters.input.typeLabel,
    filters.input.availableOnly,
    scope.kind === 'property' && filters.input.buildingId,
    scope.kind !== 'floor' && filters.input.floorId,
  ].filter(Boolean).length;
  const buildingId = filters.input.buildingId ?? '';
  const locations = useRoomLocations(scope.propertyId, buildingId, {
    buildings: expanded && scope.kind === 'property',
    floors: expanded && scope.kind !== 'floor',
  });
  return (
    <ContentActionBar
      label="Bộ lọc phòng"
      controls={
        <div className="grid items-start gap-3 sm:grid-cols-2">
          <InputField
            name="roomQ"
            type="search"
            label="Tìm mã phòng"
            value={filters.draft.search}
            maxLength={100}
            reserveErrorSpace={false}
            onChange={(e) => filters.changeText('search', e.target.value)}
            onCompositionStart={filters.compositionStart}
            onCompositionEnd={(e) =>
              filters.compositionEnd('search', e.currentTarget.value)
            }
          />
          <RoomChoice
            label="Trạng thái phòng"
            value={filters.input.status ?? 'all'}
            onChange={(value) =>
              filters.update('status', value === 'all' ? '' : value)
            }
            options={[
              { value: 'all', label: 'Tất cả trạng thái' },
              ...Object.entries(roomStatuses).map(([value, label]) => ({
                value,
                label,
              })),
            ]}
          />
          <details
            className="min-w-0 sm:col-span-2"
            open={expanded}
            onToggle={(event) => setExpanded(event.currentTarget.open)}
          >
            <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium text-primary">
              Bộ lọc thêm{advancedCount ? ` (${advancedCount})` : ''}
            </summary>
            <div className="grid items-start gap-3 py-2 sm:grid-cols-2 xl:grid-cols-3">
              <InputField
                name="roomTypeLabel"
                label="Loại phòng (khớp chính xác)"
                value={filters.draft.typeLabel}
                maxLength={100}
                reserveErrorSpace={false}
                onChange={(e) =>
                  filters.changeText('typeLabel', e.target.value)
                }
                onCompositionStart={filters.compositionStart}
                onCompositionEnd={(e) =>
                  filters.compositionEnd('typeLabel', e.currentTarget.value)
                }
              />
              <RoomLocationFields
                {...locations}
                buildingId={buildingId}
                floorId={filters.input.floorId ?? ''}
                showBuilding={scope.kind === 'property'}
                showFloor={scope.kind !== 'floor'}
                onBuildingChange={(value) =>
                  filters.update('buildingId', value)
                }
                onFloorChange={(value) => filters.update('floorId', value)}
              />
              <label
                htmlFor={availableId}
                className="flex min-h-11 cursor-pointer items-center gap-3 text-sm"
              >
                <Checkbox
                  id={availableId}
                  checked={filters.input.availableOnly ?? false}
                  onCheckedChange={(checked) =>
                    filters.update(
                      'availableOnly',
                      checked === true ? 'true' : '',
                    )
                  }
                />
                Chỉ phòng sẵn sàng cho thuê
              </label>
            </div>
          </details>
          {filters.active && (
            <Button
              variant="secondary"
              className="min-h-11 justify-self-start"
              onClick={filters.reset}
            >
              <FilterX className="size-4" aria-hidden="true" />
              Xóa bộ lọc phòng
            </Button>
          )}
        </div>
      }
    />
  );
};
