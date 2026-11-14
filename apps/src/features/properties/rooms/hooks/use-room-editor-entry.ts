import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';

import { propertyKeys } from '@/features/properties/api/property-keys';
import type { RoomRead } from '@/features/properties/api/room-contracts';
import { roomsApi } from '@/features/properties/api/room-queries';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

export const useRoomEditorEntry = (propertyId: string, id: string) => {
  const t = useTranslate();
  const context = usePropertyContext();
  const { actor } = useSession();

  const client = useQueryClient();

  const [editor, setEditor] = React.useState<{
    mode: 'edit' | 'lifecycle';
    snapshot: RoomRead;
    identity: string;
  }>();
  const [opening, setOpening] = React.useState(false);
  const [error, setError] = React.useState<unknown>();
  const generation = React.useRef(0);
  const lastMode = React.useRef<'edit' | 'lifecycle'>('edit');

  const identity = `${actor?.id}:${actor?.accessVersion}:${propertyId}:${id}`;

  const currentIdentity = React.useRef(identity);

  currentIdentity.current = identity;

  React.useEffect(() => {
    setEditor(undefined);
    setError(undefined);
    setOpening(false);

    return () => {
      generation.current += 1;
    };
  }, [identity]);

  const open = async (mode: 'edit' | 'lifecycle') => {
    if (opening) return;
    lastMode.current = mode;
    const attempt = ++generation.current;
    const expectedIdentity = identity;
    setOpening(true);
    setError(undefined);

    try {
      const access = await context.revalidateAuthority();
      if (
        !access ||
        access.actor.id !== actor?.id ||
        !access.access?.effectiveCapabilities.includes('property.manage')
      )
        return;
      const fresh = await client.fetchQuery({
        queryKey: propertyKeys.room(access.actor, propertyId, id),
        queryFn: ({ signal }) => roomsApi.detail(propertyId, id, signal),
        staleTime: 0,
      });
      if (
        mode === 'lifecycle' &&
        !['available', 'inactive'].includes(fresh.status)
      )
        throw {
          kind: 'lifecycle-conflict',
          status: 409,
          title: t(
            'properties:roomStatusChangedReloadRoomInformationToContinue',
          ),
          fieldErrors: {},
        };
      if (
        attempt === generation.current &&
        currentIdentity.current === expectedIdentity
      )
        setEditor({ mode, snapshot: fresh, identity });
    } catch (cause) {
      if (attempt === generation.current) setError(cause);
    } finally {
      if (attempt === generation.current) setOpening(false);
    }
  };

  return {
    editor: editor?.identity === identity ? editor : undefined,
    opening,
    error,
    open,
    retry: () => void open(lastMode.current),
    close: () => setEditor(undefined),
  };
};
