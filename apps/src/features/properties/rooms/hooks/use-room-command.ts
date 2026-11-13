import { roomRefreshPolicy } from '@/features/properties/api/property-keys';
import { usePropertyCommand } from '@/features/properties/shared/hooks/use-property-command';
import { useSession } from '@/lib/session/session-provider';

import { roomFieldName } from '../lib/room-validation';

export const useRoomCommand = (propertyId: string) => {
  const { actor } = useSession();

  return usePropertyCommand({
    authority: 'property-manage',
    scope: { propertyId },
    refreshPolicy: roomRefreshPolicy(actor, propertyId),
    fieldErrors: { name: roomFieldName },
  });
};
