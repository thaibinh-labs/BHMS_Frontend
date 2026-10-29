import { Link } from 'react-router';

import { DataTable, TablePrimaryLink } from '@/components/data-display';

import type { RoomRead } from '../api/room-contracts';
import { roomHref } from '../lib/property-navigation';

import { HierarchyDetailLink } from './hierarchy-detail-presentation';
import { roomLocation, roomMoney, RoomStatus } from './room-presentation';

export const RoomResults = ({
  items,
  propertyId,
  returnTo,
}: {
  items: RoomRead[];
  propertyId: string;
  returnTo: string;
}) => {
  const href = (item: RoomRead) => roomHref(propertyId, item.id, returnTo);
  return (
    <>
      <div className="hidden lg:block">
        <DataTable
          label="Danh sách phòng"
          data={items}
          getRowId={(item) => item.id}
          rowActions={(item) => (
            <HierarchyDetailLink to={href(item)} label={`phòng ${item.code}`} />
          )}
          columns={[
            {
              id: 'room',
              header: 'Phòng',
              cell: (item) => (
                <TablePrimaryLink href={href(item)}>
                  {item.code} · {item.typeLabel}
                </TablePrimaryLink>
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
            key={item.id}
            className="min-w-0 space-y-2 rounded-card border p-4 [overflow-wrap:anywhere]"
          >
            <Link
              className="inline-flex min-h-11 items-center font-medium text-primary underline"
              to={href(item)}
            >
              {item.code} · {item.typeLabel}
            </Link>
            <p className="text-sm text-muted-foreground">
              {roomLocation(item)}
            </p>
            <RoomStatus status={item.status} />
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
