import * as React from 'react';

import { Button } from '@/components/ui/button';

type WindowData = { pages: { items: { id: string }[] }[] };
export type StructureProgress = {
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  isFetching: boolean;
  isFetchNextPageError: boolean;
  isFetchPreviousPageError: boolean;
  fetchNextPage: (options: {
    cancelRefetch: boolean;
  }) => Promise<{ data?: WindowData }>;
  fetchPreviousPage: (options: {
    cancelRefetch: boolean;
  }) => Promise<{ data?: WindowData }>;
  items: { id: string }[];
  blocked: boolean;
};

export const StructureLoadMore = ({
  query,
  label,
}: {
  query: StructureProgress;
  label: string;
}) => {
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
          ? `Đã tải thêm ${new Set(added.map((item) => item.id)).size} mục.`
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
              variant="ghost"
              disabled={query.isFetching}
              onClick={(event) => void load(event, true)}
            >
              {query.isFetchPreviousPageError
                ? 'Thử tải các mục trước'
                : 'Tải các mục trước'}
            </Button>
          )}
          {query.hasNextPage && (
            <Button
              variant="ghost"
              isLoading={query.isFetching}
              onClick={(event) => void load(event, false)}
              aria-label={`${query.isFetchNextPageError ? 'Thử tải thêm' : 'Xem thêm'} ${label}`}
            >
              {query.isFetchNextPageError ? 'Thử tải thêm' : 'Xem thêm'}
            </Button>
          )}
        </div>
      )}
    </>
  );
};
