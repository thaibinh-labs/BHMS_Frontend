import { roomFilterKeys } from '@/features/properties/navigation/room-list-scope';

export type RoomTextDraft = { search: string; typeLabel: string };

/** Commit pending text as part of the user's next explicit action. */
export const applyRoomDraft = (
  params: URLSearchParams,
  draft: RoomTextDraft,
) => {
  const next = new URLSearchParams(params);
  let changed = false;

  for (const key of ['search', 'typeLabel'] as const) {
    const owned = roomFilterKeys[key];
    changed ||= (params.get(owned) ?? '') !== draft[key];
    if (draft[key]) next.set(owned, draft[key]);
    else next.delete(owned);
  }

  if (changed) next.delete('roomPage');

  return next;
};

export const roomBackgroundSearch = (search: string) => {
  const params = new URLSearchParams(search);
  params.delete('roomPreviewId');
  params.sort();

  return params.toString();
};
