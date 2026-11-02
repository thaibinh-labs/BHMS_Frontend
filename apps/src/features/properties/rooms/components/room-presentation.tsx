import { StatusBadge } from '@/components/data-display';
import type { RoomRead } from '@/features/properties/api/room-contracts';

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
export const RoomStatus = ({
  status,
  compact = false,
}: {
  status: RoomRead['status'];
  compact?: boolean;
}) => (
  <span title={compact ? undefined : status}>
    <StatusBadge
      label={
        compact
          ? {
              available: 'Trống',
              inactive: 'Ngưng',
              pending_move_in: 'Chờ nhận',
              occupied: 'Có người ở',
            }[status]
          : roomStatuses[status]
      }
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
