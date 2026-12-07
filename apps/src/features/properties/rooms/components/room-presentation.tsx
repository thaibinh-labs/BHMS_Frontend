import { StatusBadge } from '@/components/data-display';
import type { RoomRead } from '@/features/properties/api/room-contracts';
import { formatMoney } from '@/lib/i18n/format';
import { getLanguage, translate, useTranslate } from '@/lib/i18n/instance';
import type { Language } from '@/lib/i18n/language';
import type { Translate } from '@/lib/i18n/resources';

export const roomStatuses = (t: Translate = translate) =>
  ({
    available: t('common:availableToRent'),
    inactive: t('common:inactive'),
    pending_move_in: t('common:pendingMoveIn'),
    occupied: t('common:occupied'),
  }) as const;

export const roomMoney = (amount: string, language: Language = getLanguage()) =>
  formatMoney(amount, language);

export const roomLocation = (room: RoomRead, t: Translate = translate) =>
  [room.buildingName, room.floorName].filter(Boolean).join(' · ') ||
  t('properties:directlyUnderProperty');

export const RoomStatus = ({
  status,
  compact = false,
}: {
  status: RoomRead['status'];
  compact?: boolean;
}) => {
  const t = useTranslate();

  return (
    <span title={compact ? undefined : roomStatuses(t)[status]}>
      <StatusBadge
        label={
          compact
            ? {
                available: t('properties:vacant'),
                inactive: t('properties:inactive'),
                pending_move_in: t('properties:pending'),
                occupied: t('properties:occupied'),
              }[status]
            : roomStatuses(t)[status]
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
};
