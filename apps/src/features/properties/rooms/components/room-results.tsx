import { Eye } from 'lucide-react';
import { Link } from 'react-router';

import { DataTable, TablePrimaryLink } from '@/components/data-display';
import { Button, IconHoverUnderline } from '@/components/ui/button';
import { standaloneLinkDecoration } from '@/components/ui/link';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { RoomRead } from '@/features/properties/api/room-contracts';
import { roomHref } from '@/features/properties/navigation/property-links';
import {
  RoomStatus,
  roomLocation,
  roomMoney,
} from '@/features/properties/rooms/components/room-presentation';
import { HierarchyDetailLink } from '@/features/properties/shared/components/hierarchy-detail-presentation';

export const RoomResults = ({
  items,
  propertyId,
  returnTo,
  onPreview,
}: {
  items: RoomRead[];
  propertyId: string;
  returnTo: string;
  onPreview?: (id: string) => void;
}) => {
  const href = (item: RoomRead) => roomHref(propertyId, item.id, returnTo);
  const previewAction = (item: RoomRead) => (
    <TooltipProvider delayDuration={250}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="link"
            size="icon"
            className="group"
            data-room-id={item.id}
            data-room-quick
            aria-label={`Xem nhanh phòng ${item.code}`}
            onClick={() => onPreview?.(item.id)}
          >
            <IconHoverUnderline>
              <Eye className="size-4" aria-hidden="true" />
            </IconHoverUnderline>
          </Button>
        </TooltipTrigger>
        <TooltipContent>Xem nhanh</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );

  return (
    <>
      <div className="hidden lg:block">
        <DataTable
          label="Danh sách phòng"
          data={items}
          getRowId={(item) => item.id}
          tableClassName="[&_th:last-child]:w-px [&_td:last-child]:whitespace-nowrap"
          rowActions={(item) => (
            <div className="flex items-center justify-end">
              {onPreview ? (
                previewAction(item)
              ) : (
                <HierarchyDetailLink
                  to={href(item)}
                  label={`phòng ${item.code}`}
                />
              )}
            </div>
          )}
          columns={[
            {
              id: 'room',
              header: 'Phòng',
              cell: (item) => (
                <span data-room-id={item.id}>
                  <TablePrimaryLink href={href(item)}>
                    {item.code} · {item.typeLabel}
                  </TablePrimaryLink>
                </span>
              ),
            },
            { id: 'location', header: 'Vị trí', cell: roomLocation },
            {
              id: 'area',
              header: 'Diện tích',
              cell: (item) =>
                item.area ? `${item.area} m²` : 'Chưa thiết lập',
            },
            {
              id: 'occupancy',
              header: 'Người ở / sức chứa',
              cell: (item) =>
                `${item.currentOccupantCount ?? 'Chưa có dữ liệu'} / ${item.capacity}`,
            },
            {
              id: 'rent',
              header: 'Giá thuê',
              cell: (item) => roomMoney(item.currentRentalAmount),
            },
            {
              id: 'status',
              header: 'Trạng thái',
              cell: (item) => <RoomStatus status={item.status} />,
            },
          ]}
        />
      </div>
      <div className="space-y-3 lg:hidden">
        {items.map((item) => (
          <article
            data-room-id={item.id}
            key={item.id}
            className="min-w-0 space-y-2 rounded-card border p-4 [overflow-wrap:anywhere]"
          >
            <Link
              className={`inline-flex min-h-11 items-center font-medium text-primary ${standaloneLinkDecoration}`}
              to={href(item)}
            >
              {item.code} · {item.typeLabel}
            </Link>
            <p className="text-sm text-muted-foreground">
              {roomLocation(item)}
            </p>
            <RoomStatus status={item.status} />
            {onPreview && previewAction(item)}
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <div className="col-span-2">
                <dt>Giá thuê</dt>
                <dd className="font-medium">
                  {roomMoney(item.currentRentalAmount)}
                </dd>
              </div>
              <div>
                <dt>Diện tích</dt>
                <dd>{item.area ? `${item.area} m²` : 'Chưa thiết lập'}</dd>
              </div>
              <div>
                <dt>Sức chứa</dt>
                <dd>{item.capacity}</dd>
              </div>
              <div className="col-span-2">
                <dt>Người ở</dt>
                <dd>{item.currentOccupantCount ?? 'Chưa có dữ liệu'}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </>
  );
};
