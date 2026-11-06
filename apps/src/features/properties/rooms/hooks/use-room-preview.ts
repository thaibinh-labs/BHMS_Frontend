import * as React from 'react';
import { useLocation, useNavigate } from 'react-router';

import { roomBackgroundSearch } from '@/features/properties/navigation/room-workspace-transitions';
import { parseRoomPreview } from '@/lib/property-workspace-search';
import { useSession } from '@/lib/session/session-provider';

export const useRoomPreview = (
  previewParams: (id: string) => URLSearchParams,
) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { actor } = useSession();

  const identity = `${actor?.id}:${actor?.accessVersion}`;
  const preview = parseRoomPreview(new URLSearchParams(location.search));

  const provenance = React.useRef<{
    background: string;
    originKey: string;
    identity: string;
  }>();

  const background = `${location.pathname}?${roomBackgroundSearch(location.search)}`;

  const open = (id: string) => {
    const params = previewParams(id);
    const nextBackground = `${location.pathname}?${roomBackgroundSearch(params.toString())}`;
    // A pending draft changes the background query in this same push. There is
    // then no matching preceding list entry, so Close must replace rather than Back.
    const record = {
      background: nextBackground,
      originKey: location.key,
      identity,
    };
    provenance.current = nextBackground === background ? record : undefined;
    navigate(`${location.pathname}?${params}`, {
      state: { roomPreview: record },
    });
  };

  const close = () => {
    const record = provenance.current;
    const marker = location.state?.roomPreview;

    if (
      record &&
      record.identity === identity &&
      record.background === background &&
      marker?.background === record.background &&
      marker?.originKey === record.originKey
    )
      navigate(-1);
    else {
      const params = new URLSearchParams(location.search);
      params.delete('roomPreviewId');
      navigate(`${location.pathname}?${params}`, {
        replace: true,
        state: null,
      });
    }
  };

  return { ...preview, open, close, background };
};
