import { Link } from 'react-router';

import { standaloneLinkDecoration } from '@/components/ui/link';
import { RoomContractHistory } from '@/features/contracts/contract-reads';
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
import { formatArea } from '@/lib/i18n/format';
import { useTranslate, useLanguage } from '@/lib/i18n/instance';

export const RoomDetailContent = ({
  item,
  returnTo,
}: {
  item: RoomRead;
  returnTo?: string;
}) => {
  const t = useTranslate();
  const language = useLanguage();

  const propertyId = item.propertyId;

  return (
    <div className="space-y-section">
      <HierarchyDetailSection title={t('properties:roomInformation')}>
        <dl className="divide-y">
          <HierarchyFact label={t('properties:roomCode')}>
            {item.code}
          </HierarchyFact>
          <HierarchyFact label={t('common:roomType')}>
            {item.typeLabel}
          </HierarchyFact>
          <HierarchyFact label={t('properties:location')}>
            {item.buildingId ? (
              <>
                <Link
                  className={`inline-flex min-h-touch max-w-full items-center text-primary ${standaloneLinkDecoration}`}
                  to={buildingHref(propertyId, item.buildingId, returnTo)}
                >
                  {item.buildingName ?? t('common:building')}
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
                      {item.floorName ?? t('common:floor')}
                    </Link>
                  </>
                )}
              </>
            ) : (
              t('properties:directlyUnderProperty')
            )}
          </HierarchyFact>
          <HierarchyFact label={t('common:area')}>
            {item.area
              ? `${formatArea(item.area, language)} m²`
              : t('properties:notConfigured')}
          </HierarchyFact>
          <HierarchyFact label={t('properties:rent')}>
            {roomMoney(item.currentRentalAmount, language)}
          </HierarchyFact>
          <HierarchyFact label={t('common:capacity')}>
            {item.capacity}
          </HierarchyFact>
          <HierarchyFact label={t('properties:residents')}>
            {item.currentOccupantCount}
          </HierarchyFact>
          <HierarchyFact label={t('common:status')}>
            <RoomStatus status={item.status} />
          </HierarchyFact>
        </dl>
      </HierarchyDetailSection>
      <RoomContractHistory propertyId={propertyId} roomId={item.id} />
      <p>{t('properties:meterInformationIsNotConnectedYet')}</p>
    </div>
  );
};
