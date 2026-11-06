import { usePropertyCommand } from '@/features/properties/shared/hooks/use-property-command';
import { roomRefreshPolicy } from '@/lib/query-keys';
import { useSession } from '@/lib/session/session-provider';

import { roomFieldError, roomFieldName } from '../lib/room-validation';

export const useRoomCommand = (propertyId: string) => {
  const { actor } = useSession();

  return usePropertyCommand({
    authority: 'property-manage',
    scope: { propertyId },
    refreshPolicy: roomRefreshPolicy(actor, propertyId),
    fieldErrors: { name: roomFieldName, message: roomFieldError },
  });
};
