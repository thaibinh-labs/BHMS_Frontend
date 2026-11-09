import * as React from 'react';
import { useLocation, useSearchParams } from 'react-router';

import {
  parseRoomListFilters,
  roomFilterKeys,
  type RoomFilterKey,
  type RoomListScope,
} from '@/features/properties/navigation/room-list-scope';
import { applyRoomDraft } from '@/features/properties/navigation/room-workspace-transitions';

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

  const settleExplicitAction = () => {
    cancel();

    if (composing.current) {
      // An explicit action can arrive before an IME's trailing compositionEnd.
      // Cancel unfinished text rather than sending it or allowing a late timer
      // to replace the user's newer scope/preview selection.
      composing.current = false;
      currentDraft.current = {
        search: params.get('roomQ') ?? '',
        typeLabel: params.get('roomTypeLabel') ?? '',
      };
      setDraft(currentDraft.current);
    }
  };

  const ownedSignature = JSON.stringify(
    Object.values(roomFilterKeys).map((key) => params.getAll(key)),
  );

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
    // Preview-only/history state changes do not cancel or reset Room drafts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, ownedSignature]);

  // Only unmount cancels here: this hook's own URL writes can render after the
  // user has typed again, and must not drop that pending commit.
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const commit = (key?: RoomFilterKey, value = '') => {
    setParams(
      (current) => {
        const next = applyRoomDraft(current, currentDraft.current);
        next.delete('roomPreviewId');

        if (key) {
          if (value) next.set(roomFilterKeys[key], value);
          else next.delete(roomFilterKeys[key]);
          if (key === 'buildingId') next.delete('roomFloorId');

          if (key === 'independentOnly' && value === 'true') {
            next.delete('roomBuildingId');
            next.delete('roomFloorId');
          }

          if (
            key === 'buildingId' ||
            key === 'floorId' ||
            (key === 'independentOnly' && value === 'false')
          )
            next.delete('roomIndependentOnly');
        }

        if (key !== 'page') next.delete('roomPage');
        localNavigation.current = `?${next.toString()}`;

        return next;
      },
      { replace: !key },
    );
  };

  // The debounce must commit against the newest URL, not the params of the
  // render that started it, or it would undo a location chosen meanwhile.
  const latestCommit = React.useRef(commit);
  latestCommit.current = commit;

  const changeText = (key: 'search' | 'typeLabel', value: string) => {
    currentDraft.current = { ...currentDraft.current, [key]: value };
    setDraft(currentDraft.current);
    cancel();
    if (!composing.current)
      timer.current = setTimeout(() => latestCommit.current(), 350);
  };

  const reset = (locationOnly = false, all = false) => {
    settleExplicitAction();
    composing.current = false;
    if (!locationOnly) currentDraft.current = { search: '', typeLabel: '' };
    setDraft(currentDraft.current);
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete('roomPreviewId');
        const keys = locationOnly
          ? ['roomBuildingId', 'roomFloorId', 'roomIndependentOnly', 'roomPage']
          : [
              'roomQ',
              'roomStatus',
              'roomTypeLabel',
              'roomAvailableOnly',
              'roomPage',
            ];
        if (all)
          keys.push('roomBuildingId', 'roomFloorId', 'roomIndependentOnly');
        keys.forEach((key) => next.delete(key));

        if (locationOnly) {
          for (const key of ['search', 'typeLabel'] as const) {
            if (currentDraft.current[key])
              next.set(roomFilterKeys[key], currentDraft.current[key]);
            else next.delete(roomFilterKeys[key]);
          }
        }

        localNavigation.current = `?${next.toString()}`;

        return next;
      },
      { replace: false },
    );
  };

  return {
    ...parsed,
    draft,
    changeText,
    previewParams: (id: string) => {
      settleExplicitAction();
      const next = applyRoomDraft(params, currentDraft.current);
      next.set('roomPreviewId', id);
      localNavigation.current = `?${next}`;

      return next;
    },
    selectLocation: (
      buildingId?: string,
      floorId?: string,
      independentOnly = false,
    ) => {
      settleExplicitAction();
      setParams((current) => {
        const next = applyRoomDraft(current, currentDraft.current);
        next.delete('roomPreviewId');
        next.delete('roomPage');
        if (independentOnly) next.set('roomIndependentOnly', 'true');
        else next.delete('roomIndependentOnly');
        if (buildingId) next.set('roomBuildingId', buildingId);
        else next.delete('roomBuildingId');
        if (floorId) next.set('roomFloorId', floorId);
        else next.delete('roomFloorId');
        localNavigation.current = `?${next}`;

        return next;
      });
    },
    reset: () => reset(),
    resetAll: () => reset(false, true),
    clearLocation: () => reset(true),
    recover: () => {
      cancel();
      composing.current = false;
      currentDraft.current = { search: '', typeLabel: '' };
      setDraft(currentDraft.current);
      setParams((current) => {
        const next = new URLSearchParams(current);
        next.delete('roomPreviewId');
        Object.values(roomFilterKeys).forEach((key) => next.delete(key));

        return next;
      });
    },
    active: Object.values(roomFilterKeys).some((key) => params.has(key)),
    update: (key: RoomFilterKey, value: string) => {
      settleExplicitAction();

      if (key === 'search' || key === 'typeLabel') {
        currentDraft.current = { ...currentDraft.current, [key]: value };
        setDraft(currentDraft.current);
      }

      commit(key, value);
    },
    compositionStart: () => {
      cancel();
      composing.current = true;
    },
    compositionEnd: (key: 'search' | 'typeLabel', value: string) => {
      if (!composing.current) {
        setDraft({ ...currentDraft.current });

        return;
      }

      composing.current = false;
      changeText(key, value);
    },
  };
};
