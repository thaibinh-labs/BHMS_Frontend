import * as React from 'react';
import { useLocation, useSearchParams } from 'react-router';

import {
  parseRoomListFilters,
  roomFilterKeys,
  type RoomFilterKey,
  type RoomListScope,
} from '../lib/room-list-scope';

export const useRoomFilters = (scope: RoomListScope) => {
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const parsed = parseRoomListFilters(location.search, scope);
  const [draft, setDraft] = React.useState({
    search: params.get('roomQ') ?? '',
    typeLabel: params.get('roomTypeLabel') ?? '',
  });
  const currentDraft = React.useRef(draft);
  const timer = React.useRef<ReturnType<typeof setTimeout>>();
  const composing = React.useRef(false);
  const localNavigation = React.useRef<string | null>(null);
  const cancel = () => clearTimeout(timer.current);
  React.useEffect(() => {
    if (localNavigation.current !== location.search) {
      clearTimeout(timer.current);
      composing.current = false;
      const url = new URLSearchParams(location.search);
      const next = {
        search: url.get('roomQ') ?? '',
        typeLabel: url.get('roomTypeLabel') ?? '',
      };
      currentDraft.current = next;
      setDraft(next);
    }
    localNavigation.current = null;
    return () => clearTimeout(timer.current);
  }, [location.key, location.pathname, location.search]);
  const commit = (key?: RoomFilterKey, value = '') => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const textKey of ['search', 'typeLabel'] as const) {
          const text = currentDraft.current[textKey];
          if (text) next.set(roomFilterKeys[textKey], text);
          else next.delete(roomFilterKeys[textKey]);
        }
        if (key) {
          if (value) next.set(roomFilterKeys[key], value);
          else next.delete(roomFilterKeys[key]);
          if (key === 'buildingId') next.delete('roomFloorId');
        }
        if (key !== 'page') next.delete('roomPage');
        localNavigation.current = `?${next.toString()}`;
        return next;
      },
      { replace: true },
    );
  };
  const changeText = (key: 'search' | 'typeLabel', value: string) => {
    currentDraft.current = { ...currentDraft.current, [key]: value };
    setDraft(currentDraft.current);
    cancel();
    if (!composing.current) timer.current = setTimeout(() => commit(), 350);
  };
  const reset = () => {
    cancel();
    composing.current = false;
    currentDraft.current = { search: '', typeLabel: '' };
    setDraft(currentDraft.current);
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        Object.values(roomFilterKeys).forEach((key) => next.delete(key));
        localNavigation.current = `?${next.toString()}`;
        return next;
      },
      { replace: true },
    );
  };
  return {
    ...parsed,
    draft,
    changeText,
    reset,
    active: Object.values(roomFilterKeys).some((key) => params.has(key)),
    update: (key: RoomFilterKey, value: string) => {
      cancel();
      commit(key, value);
    },
    compositionStart: () => {
      cancel();
      composing.current = true;
    },
    compositionEnd: (key: 'search' | 'typeLabel', value: string) => {
      composing.current = false;
      changeText(key, value);
    },
  };
};
