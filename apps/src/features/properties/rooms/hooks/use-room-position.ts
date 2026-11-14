import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { useLocation, useNavigationType } from 'react-router';

import { isRoomListKey } from '@/features/properties/api/property-keys';
import { roomBackgroundSearch } from '@/features/properties/navigation/room-workspace-transitions';
import { useSession } from '@/lib/session/session-provider';

type Position = { top: number; left: number; roomId?: string; quick?: boolean };
type PositionCache = { positions: Map<string, Position>; owner?: string };

const caches = new WeakMap<QueryClient, PositionCache>();

export const roomPositionCache = (client: QueryClient) => {
  let cache = caches.get(client);

  if (!cache) {
    const created: PositionCache = { positions: new Map() };
    // SessionCacheBoundary removes the old actor's queries even when the workspace
    // is unmounted. Observe that removal for the lifetime of this QueryClient.
    client.getQueryCache().subscribe((event) => {
      const key = event.query.queryKey;

      if (
        event.type === 'removed' &&
        isRoomListKey(event.query) &&
        created.owner === `${key[1]}:${key[2]}`
      ) {
        created.positions.clear();
        created.owner = undefined;
      }
    });
    cache = created;
    caches.set(client, cache);
  }

  return cache;
};

export const useRoomPosition = (ready: boolean) => {
  const { actor } = useSession();

  const cache = roomPositionCache(useQueryClient());
  const { positions } = cache;

  const location = useLocation();
  const navigationType = useNavigationType();

  const root = React.useRef<HTMLDivElement>(null);

  const identity = `${actor?.id}:${actor?.accessVersion}`;
  const key = `${identity}:${location.pathname}?${roomBackgroundSearch(location.search)}`;

  const [restoreRequest, requestRestore] = React.useReducer(
    (value: number) => value + 1,
    0,
  );
  const requestHandled = React.useRef(0);
  // Direct preview entry restores only after its overlay releases scroll lock.
  const restored = React.useRef<string | undefined>(
    new URLSearchParams(location.search).has('roomPreviewId') ? key : undefined,
  );

  React.useLayoutEffect(() => {
    if (cache.owner !== identity) {
      positions.clear();
      cache.owner = identity;
    }
  }, [identity, cache, positions]);

  const capture = React.useCallback(
    (roomId?: string, quick = false) => {
      const element = root.current;
      if (
        !element ||
        cache.owner !== identity ||
        document.body.hasAttribute('data-scroll-locked')
      )
        return;
      const active = document.activeElement;
      positions.delete(key);
      positions.set(key, {
        top: (document.scrollingElement ?? document.documentElement).scrollTop,
        left:
          element
            .querySelector('table')
            ?.closest<HTMLElement>('[role="region"]')?.scrollLeft ?? 0,
        roomId:
          roomId ??
          (active instanceof HTMLElement
            ? active.closest<HTMLElement>('[data-room-id]')?.dataset.roomId
            : undefined),
        quick:
          quick ||
          (active instanceof HTMLElement &&
            active.hasAttribute('data-room-quick')),
      });
      while (positions.size > 20)
        positions.delete(positions.keys().next().value!);
    },
    [cache, identity, key, positions],
  );

  React.useLayoutEffect(() => () => capture(), [capture]);

  React.useLayoutEffect(() => {
    if (
      !ready ||
      (restored.current === key && requestHandled.current === restoreRequest)
    )
      return;
    const explicitRestore = requestHandled.current !== restoreRequest;
    requestHandled.current = restoreRequest;
    restored.current = key;
    const active = document.activeElement;
    // A local filter action owns focus. History and explicit preview/detail
    // restoration still use the saved table position below.
    if (
      !explicitRestore &&
      navigationType !== 'POP' &&
      active instanceof HTMLElement &&
      root.current?.contains(active) &&
      active.closest('[data-room-filters]')
    )
      return;
    const saved = positions.get(key);
    if (!saved && !restoreRequest) return;
    const row = Array.from(
      root.current?.querySelectorAll<HTMLElement>('[data-room-id]') ?? [],
    ).find(
      (element) =>
        element.dataset.roomId === saved?.roomId &&
        element.getClientRects().length > 0,
    );
    (
      (saved?.quick
        ? Array.from(
            root.current?.querySelectorAll<HTMLElement>('[data-room-quick]') ??
              [],
          ).find(
            (element) =>
              element.dataset.roomId === saved.roomId &&
              element.getClientRects().length > 0,
          )
        : row?.querySelector<HTMLElement>('a')) ??
      root.current?.querySelector<HTMLElement>('[data-room-results-heading]')
    )?.focus({ preventScroll: true });
    const horizontal = root.current
      ?.querySelector('table')
      ?.closest<HTMLElement>('[role="region"]');
    if (horizontal) horizontal.scrollLeft = saved?.left ?? 0;
    (document.scrollingElement ?? document.documentElement).scrollTop =
      saved?.top ??
      (document.scrollingElement ?? document.documentElement).scrollTop;
  }, [key, ready, positions, restoreRequest, navigationType]);

  return { root, capture, restore: requestRestore };
};
