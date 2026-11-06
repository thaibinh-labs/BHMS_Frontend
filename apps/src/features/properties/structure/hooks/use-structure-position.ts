import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { useLocation } from 'react-router';

import { useSession } from '@/lib/session/session-provider';

type Saved = { top: number; focus?: string };
type Cache = { owner: string; entries: Map<string, Saved> };

const caches = new WeakMap<QueryClient, Cache>();

export const useStructurePosition = (ready: boolean) => {
  const client = useQueryClient();

  const { actor } = useSession();
  const location = useLocation();

  const owner = `${actor?.id}:${actor?.accessVersion}`;

  if (!caches.has(client)) {
    const cache = { owner, entries: new Map<string, Saved>() };
    caches.set(client, cache);
    client.getQueryCache().subscribe((event) => {
      if (
        event.type === 'removed' &&
        event.query.queryKey[0] === 'actor' &&
        [
          'rooms',
          'structure-rooms',
          'structure-buildings',
          'structure-floors',
        ].includes(String(event.query.queryKey[3])) &&
        cache.owner === `${event.query.queryKey[1]}:${event.query.queryKey[2]}`
      )
        cache.entries.clear();
    });
  }

  const cache = caches.get(client)!;
  const params = new URLSearchParams(location.search);
  params.sort();
  const key = `${location.pathname}?${params}`;

  const root = React.useRef<HTMLDivElement>(null);
  const restored = React.useRef<string>();

  React.useLayoutEffect(() => {
    if (cache.owner !== owner) {
      cache.owner = owner;
      cache.entries.clear();
    }
  }, [cache, owner]);

  const capture = React.useCallback(() => {
    if (
      !root.current ||
      cache.owner !== owner ||
      document.body.hasAttribute('data-scroll-locked')
    )
      return;
    const active =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : undefined;
    if (cache.entries.has(key) && (!active || !root.current.contains(active)))
      return;
    cache.entries.delete(key);
    cache.entries.set(key, {
      top: (document.scrollingElement ?? document.documentElement).scrollTop,
      focus: active?.closest<HTMLElement>('[data-structure-focus]')?.dataset
        .structureFocus,
    });
    while (cache.entries.size > 20)
      cache.entries.delete(cache.entries.keys().next().value!);
  }, [cache, key, owner]);

  React.useLayoutEffect(() => () => capture(), [capture]);

  React.useLayoutEffect(() => {
    if (
      !ready ||
      restored.current === key ||
      document.body.hasAttribute('data-scroll-locked')
    )
      return;
    const saved = cache.entries.get(key);

    if (!saved) {
      restored.current = key;

      return;
    }

    const frame = window.requestAnimationFrame(() => {
      restored.current = key;
      const target =
        Array.from(
          root.current?.querySelectorAll<HTMLElement>(
            '[data-structure-focus]',
          ) ?? [],
        ).find((node) => node.dataset.structureFocus === saved.focus) ??
        root.current?.querySelector<HTMLElement>('[data-structure-heading]') ??
        root.current;
      target?.focus({ preventScroll: true });
      (document.scrollingElement ?? document.documentElement).scrollTop =
        saved.top;
    });

    return () => window.cancelAnimationFrame(frame);
  }, [cache, key, ready]);

  return { root, capture };
};
