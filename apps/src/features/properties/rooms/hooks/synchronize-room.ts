import { notify } from '@/components/ui/notifications';
import { type RoomRead } from '@/features/properties/api/room-contracts';
import { roomsApi } from '@/features/properties/api/room-queries';
import { hierarchyKeys } from '@/lib/query-keys';
import { useSession } from '@/lib/session/session-provider';

import { useRoomCommand } from './use-room-command';

export const synchronizeRoom = async ({
  propertyId,
  id,
  current,
  command,
  actor,
  accept,
}: {
  propertyId: string;
  id: string;
  current: () => boolean;
  command: ReturnType<typeof useRoomCommand>;
  actor: ReturnType<typeof useSession>['actor'];
  accept: (read: RoomRead) => void;
}) => {
  const read = await roomsApi.detail(propertyId, id).catch(() => null);

  if (!current()) {
    // A known commit still invalidates its captured scope, but must not seed
    // obsolete session data or invoke callbacks in a newer editor.
    await command.refresh().catch(() => undefined);

    return null;
  }

  if (!read) {
    // The write is known to be committed even if enriched detail cannot load.
    // Refresh ownership suppresses individual read-error toasts; warn once below.
    await command.refresh().catch(() => undefined);
    notify({
      type: 'warning',
      title: 'Đã lưu thay đổi.',
      message: 'Không thể tải lại phòng. Hãy tải lại trước khi tiếp tục.',
      actorId: actor?.id,
      resource: 'properties:command',
    });

    return null;
  }

  command.client.setQueryData(hierarchyKeys.room(actor, propertyId, id), read);
  accept(read);

  return read;
};
