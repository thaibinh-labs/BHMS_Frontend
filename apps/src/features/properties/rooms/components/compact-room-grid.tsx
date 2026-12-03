import { Plus } from 'lucide-react';
import { useId } from 'react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import type { RoomRead } from '@/features/properties/api/room-contracts';
import { roomHref } from '@/features/properties/navigation/property-links';
import { RoomStatus } from '@/features/properties/rooms/components/room-presentation';
import { useTranslate } from '@/lib/i18n/instance';

const tileFrame =
  'grid h-40 w-full min-w-0 rounded-control border p-3 text-center transition-colors hover:border-primary hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

export const CompactRoomGrid = ({
  items,
  returnTo,
  create,
}: {
  items: RoomRead[];
  returnTo: string;
  create?: {
    label: string;
    disabled: boolean;
    onClick: () => void;
    reasonId?: string;
    focusKey: string;
  };
}) => {
  const t = useTranslate();

  const id = useId();

  return (
    <ul className="grid min-w-0 grid-cols-[repeat(auto-fill,minmax(min(100%,8rem),9rem))] justify-start gap-2">
      {create && (
        <li className="min-w-0">
          <Button
            variant="tertiary"
            className={`${tileFrame} border-dashed text-muted-foreground`}
            aria-label={create.label}
            aria-describedby={create.reasonId}
            disabled={create.disabled}
            onClick={create.onClick}
            data-structure-focus={create.focusKey}
          >
            <span className="flex flex-col items-center gap-2 text-sm font-medium">
              <Plus className="size-5" aria-hidden="true" />
              {t('properties:addRoom')}
            </span>
          </Button>
        </li>
      )}
      {items.map((room) => {
        const type = room.typeLabel?.trim() || t('common:noDataYet');

        return (
          <li key={room.id} className="min-w-0">
            <Link
              data-structure-focus={`room-${room.id}`}
              data-structure-item
              className={`${tileFrame} grid-rows-[3rem_2.625rem_minmax(1.5rem,1fr)] gap-1`}
              to={roomHref(room.propertyId, room.id, returnTo)}
              aria-label={t('properties:roomValueValue', {
                v0: room.code,
                v1: room.buildingName
                  ? `${room.buildingName} · ${room.floorName}`
                  : t('properties:independentRoom'),
              })}
              aria-describedby={`${id}-${room.id}-type ${id}-${room.id}-status`}
            >
              <span className="flex min-w-0 items-center justify-center">
                <span className="line-clamp-2 break-words text-base font-semibold leading-6 [overflow-wrap:anywhere]">
                  {room.code}
                </span>
              </span>
              <span
                id={`${id}-${room.id}-type`}
                className="line-clamp-2 min-w-0 self-center break-words text-sm leading-normal text-muted-foreground [overflow-wrap:anywhere]"
              >
                {type}
              </span>
              <span
                id={`${id}-${room.id}-status`}
                className="flex min-w-0 items-end justify-center"
              >
                <RoomStatus status={room.status} compact />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
};
