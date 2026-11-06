import { Link } from 'react-router';

import { standaloneLinkDecoration } from '@/components/ui/link';
import type { RoomRead } from '@/features/properties/api/room-contracts';
import {
  buildingHref,
  floorHref,
} from '@/features/properties/navigation/property-links';
import {
  RoomStatus,
  roomMoney,
} from '@/features/properties/rooms/components/room-presentation';
import {
  HierarchyDetailSection,
  HierarchyFact,
} from '@/features/properties/shared/components/hierarchy-detail-presentation';

export const RoomDetailContent = ({
  item,
  returnTo,
}: {
  item: RoomRead;
  returnTo?: string;
}) => {
  const propertyId = item.propertyId;

  return (
    <div className="space-y-section">
      <HierarchyDetailSection title="Thông tin phòng">
        <dl className="divide-y">
          <HierarchyFact label="Mã phòng">{item.code}</HierarchyFact>
          <HierarchyFact label="Loại phòng">{item.typeLabel}</HierarchyFact>
          <HierarchyFact label="Vị trí">
            {item.buildingId ? (
              <>
                <Link
                  className={`inline-flex min-h-touch max-w-full items-center text-primary ${standaloneLinkDecoration}`}
                  to={buildingHref(propertyId, item.buildingId, returnTo)}
                >
                  {item.buildingName ?? 'Tòa nhà'}
                </Link>
                {item.floorId && (
                  <>
                    {' '}
                    ·{' '}
                    <Link
                      className={`inline-flex min-h-touch max-w-full items-center text-primary ${standaloneLinkDecoration}`}
                      to={floorHref(
                        propertyId,
                        item.buildingId,
                        item.floorId,
                        returnTo,
                      )}
                    >
                      {item.floorName ?? 'Tầng'}
                    </Link>
                  </>
                )}
              </>
            ) : (
              'Trực thuộc khu trọ'
            )}
          </HierarchyFact>
          <HierarchyFact label="Diện tích">
            {item.area ? `${item.area} m²` : 'Chưa thiết lập'}
          </HierarchyFact>
          <HierarchyFact label="Giá thuê">
            {roomMoney(item.currentRentalAmount)}
          </HierarchyFact>
          <HierarchyFact label="Sức chứa">{item.capacity}</HierarchyFact>
          <HierarchyFact label="Người ở">
            {item.currentOccupantCount ?? 'Chưa có dữ liệu'}
          </HierarchyFact>
          <HierarchyFact label="Trạng thái">
            <RoomStatus status={item.status} />
          </HierarchyFact>
        </dl>
      </HierarchyDetailSection>
      <p>Thông tin người ở, hợp đồng và đồng hồ chưa được kết nối.</p>
    </div>
  );
};
