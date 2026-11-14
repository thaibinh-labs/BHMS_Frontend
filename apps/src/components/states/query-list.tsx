import * as React from 'react';

import { useTranslate } from '@/lib/i18n/instance';

import { QueryState } from './query-state';

/** The query fields a list needs, typed structurally so `components` stays free of react-query. */
type ListQuery = {
  isPending: boolean;
  isFetching: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => unknown;
};

/**
 * Loading, error with retry, background refresh, invalid input and empty states for a
 * list; renders `children` only for a successful, non-empty result.
 */
export const QueryList = <Data, Item>({
  query,
  items,
  invalid,
  empty,
  children,
}: {
  query: ListQuery & { data: Data | undefined };
  items: (data: Data) => readonly Item[];
  /** Replaces loading and results when the URL input cannot be queried. */
  invalid?: React.ReactNode;
  empty: React.ReactNode;
  children: (items: readonly Item[], data: Data) => React.ReactNode;
}) => {
  const t = useTranslate();
  const data = invalid || query.isError ? undefined : query.data;
  const rows = data === undefined ? undefined : items(data);

  return (
    <>
      {invalid || (
        <QueryState
          pending={query.isPending}
          error={query.error}
          retry={() => void query.refetch()}
        />
      )}
      {query.isFetching && !query.isPending && (
        <p role="status" className="text-metadata text-muted-foreground">
          {t('common:updatingList')}
        </p>
      )}
      {rows && (rows.length ? children(rows, data as Data) : empty)}
    </>
  );
};
