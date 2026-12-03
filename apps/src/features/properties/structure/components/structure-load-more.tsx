import * as React from 'react';

import { Button } from '@/components/ui/button';
import { useTranslate } from '@/lib/i18n/instance';

type WindowData = {
  pages: {
    items: {
      id: string;
    }[];
  }[];
};
export type StructureProgress = {
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  isFetching: boolean;
  isFetchNextPageError: boolean;
  isFetchPreviousPageError: boolean;
  fetchNextPage: (options: { cancelRefetch: boolean }) => Promise<{
    data?: WindowData;
  }>;
  fetchPreviousPage: (options: { cancelRefetch: boolean }) => Promise<{
    data?: WindowData;
  }>;
  items: {
    id: string;
  }[];
  blocked: boolean;
};

export const StructureLoadMore = ({
  query,
  label,
}: {
  query: StructureProgress;
  label: string;
}) => {
  const t = useTranslate();

  const lock = React.useRef(false);
  const [announcement, setAnnouncement] = React.useState('');

  const load = async (
    event: React.MouseEvent<HTMLButtonElement>,
    previous: boolean,
  ) => {
    if (lock.current || query.isFetching) return;
    lock.current = true;
    const button = event.currentTarget;
    const keyboard = event.detail === 0;
    const collection = button.closest('[data-structure-collection]');
    const nodes = Array.from(
      collection?.querySelectorAll<HTMLElement>('[data-structure-item]') ?? [],
    );
    const anchor = nodes.find(
      (node) => node.getBoundingClientRect().bottom > 64,
    );
    const top = anchor?.getBoundingClientRect().top;
    const known = new Set(query.items.map((item) => item.id));

    try {
      const result = await (
        previous ? query.fetchPreviousPage : query.fetchNextPage
      )({ cancelRefetch: false });
      const added =
        result.data?.pages
          .flatMap((page) => page.items)
          .filter((item) => !known.has(item.id)) ?? [];
      setAnnouncement(
        added.length
          ? t('properties:loadedValueMoreItems', {
              v0: new Set(added.map((item) => item.id)).size,
            })
          : '',
      );
      window.requestAnimationFrame(() =>
        window.requestAnimationFrame(() => {
          if (!collection?.isConnected) return;
          if (previous && anchor?.isConnected && top !== undefined)
            window.scrollBy(0, anchor.getBoundingClientRect().top - top);

          if (keyboard && !button.isConnected) {
            const target = previous
              ? anchor
              : Array.from(
                  collection.querySelectorAll<HTMLElement>(
                    '[data-structure-item]',
                  ),
                ).find((node) => !nodes.includes(node));
            (
              target ??
              collection.querySelector<HTMLElement>('[data-structure-item]')
            )?.focus({ preventScroll: true });
          }
        }),
      );
    } finally {
      lock.current = false;
    }
  };

  return (
    <>
      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
      {!query.blocked && (query.hasPreviousPage || query.hasNextPage) && (
        <div className="flex flex-wrap justify-center gap-2">
          {query.hasPreviousPage && (
            <Button
              variant="tertiary"
              disabled={query.isFetching}
              onClick={(event) => void load(event, true)}
            >
              {query.isFetchPreviousPageError
                ? t('properties:retryLoadingPreviousItems')
                : t('properties:loadPreviousItems')}
            </Button>
          )}
          {query.hasNextPage && (
            <Button
              variant="tertiary"
              isLoading={query.isFetching}
              onClick={(event) => void load(event, false)}
              aria-label={`${query.isFetchNextPageError ? t('common:retryLoadingMore') : t('properties:showMore')} ${label}`}
            >
              {query.isFetchNextPageError
                ? t('common:retryLoadingMore')
                : t('properties:showMore')}
            </Button>
          )}
        </div>
      )}
    </>
  );
};
