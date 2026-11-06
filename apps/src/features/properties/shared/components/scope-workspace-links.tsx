import { Link, useLocation } from 'react-router';

import { Button } from '@/components/ui/button';
import {
  scopedRoomsHref,
  structureHref,
  workspaceRoomsHref,
} from '@/features/properties/navigation/property-links';
import type { RoomListScope } from '@/features/properties/navigation/room-list-scope';

export const WorkspaceRoomLink = ({
  scope,
  label = 'Xem phòng',
}: {
  scope: RoomListScope;
  label?: string;
}) => {
  const location = useLocation();
  const source = location.pathname + location.search;
  const href = workspaceRoomsHref(scope, location.search, source);

  return (
    <Button asChild variant="link" className="min-h-11 px-1">
      <Link to={href ?? scopedRoomsHref(scope, '', source)!}>
        {href ? label : 'Xóa bộ lọc và xem phòng'}
      </Link>
    </Button>
  );
};

export const ScopeWorkspaceLinks = ({
  scope,
}: {
  scope: Extract<RoomListScope, { kind: 'building' | 'floor' }>;
}) => {
  const location = useLocation();
  const source = location.pathname + location.search;
  const rooms = scopedRoomsHref(scope, location.search, source);

  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-2">
      {rooms ? (
        <Button asChild variant="link" className="min-h-11 px-0">
          <Link to={rooms}>Xem phòng</Link>
        </Button>
      ) : (
        <>
          <p role="status" className="text-sm">
            Bộ lọc phòng không hợp lệ hoặc mâu thuẫn với vị trí này.
          </p>
          <Button asChild variant="link" className="min-h-11 px-0">
            <Link to={scopedRoomsHref(scope, '', source)!}>
              Xóa bộ lọc và xem phòng tại đây
            </Link>
          </Button>
        </>
      )}
      <Button asChild variant="link" className="min-h-11 px-0">
        <Link
          to={structureHref(
            scope.propertyId,
            scope.buildingId,
            scope.kind === 'building' ? location.search : '',
            scope.kind === 'floor' ? scope.floorId : undefined,
          )}
        >
          Quản lý cấu trúc
        </Link>
      </Button>
    </div>
  );
};
