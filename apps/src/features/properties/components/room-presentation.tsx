import { StatusBadge } from '@/components/data-display';

import type { RoomRead } from '../api/room-contracts';

export const roomStatuses = {
  available: 'Sẵn sàng cho thuê',
  inactive: 'Ngưng hoạt động',
  pending_move_in: 'Chờ nhận phòng',
  occupied: 'Đang có người ở',
} as const;
export const roomMoney = (amount: string) =>
  `${amount.replace(/\B(?=(\d{3})+(?!\d))/g, '.')} ₫`;
export const roomLocation = (room: RoomRead) =>
  [room.buildingName, room.floorName].filter(Boolean).join(' · ') ||
  'Trực thuộc khu trọ';
export const RoomStatus = ({ status }: { status: RoomRead['status'] }) => (
  <span title={status}>
    <StatusBadge
      label={roomStatuses[status]}
      tone={
        status === 'available'
          ? 'success'
          : status === 'pending_move_in'
            ? 'warning'
            : status === 'occupied'
              ? 'information'
              : 'secondary'
      }
    />
  </span>
);
