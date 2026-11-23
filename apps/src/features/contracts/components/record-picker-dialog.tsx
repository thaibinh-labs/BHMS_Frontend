import { Check } from 'lucide-react';
import * as React from 'react';

import { DataTable, TableActionButton } from '@/components/data-display';
import type { DataTableColumn } from '@/components/data-display';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormDialog, FormDialogBody } from '@/components/ui/dialog/form-dialog';
import { Input } from '@/components/ui/input';
import { isApiError } from '@/lib/api-error';
import { useTranslate } from '@/lib/i18n/instance';

const pageSize = 10;
const debounceMs = 300;

export type PickerQuery = {
  search: string;
  filter: string;
  page: number;
  pageSize: number;
};

/**
 * Picks one record from a table that loads ten at a time, by search and an optional
 * filter. A click on the row, or its button for the keyboard, picks it and closes.
 */
export const RecordPickerDialog = <Row,>({
  title,
  description,
  searchLabel,
  filter,
  fetchPage,
  columns,
  getId,
  rowLabel,
  pickable,
  onPick,
  close,
  emptyText,
  footer,
}: {
  title: string;
  description?: string;
  searchLabel: string;
  filter?: { label: string; options: { value: string; label: string }[] };
  fetchPage: (
    query: PickerQuery,
    signal: AbortSignal,
  ) => Promise<{ items: readonly Row[]; totalCount: number }>;
  columns: DataTableColumn<Row>[];
  getId: (row: Row) => string;
  rowLabel: (row: Row) => string;
  pickable: (row: Row) => boolean;
  onPick: (row: Row) => void;
  close: () => void;
  emptyText: string;
  footer?: React.ReactNode;
}) => {
  const t = useTranslate();
  const [query, setQuery] = React.useState({
    search: '',
    filter: filter?.options[0]?.value ?? '',
    page: 1,
  });
  const [items, setItems] = React.useState<readonly Row[]>([]);
  const [total, setTotal] = React.useState(0);
  const [state, setState] = React.useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const [attempt, setAttempt] = React.useState(0);
  const fetchRef = React.useRef(fetchPage);
  React.useEffect(() => {
    fetchRef.current = fetchPage;
  });

  React.useEffect(() => {
    const controller = new AbortController();
    setState('loading');
    const timer = window.setTimeout(
      () =>
        void fetchRef
          .current({ ...query, pageSize }, controller.signal)
          .then((result) => {
            setItems((current) =>
              query.page === 1 ? result.items : [...current, ...result.items],
            );
            setTotal(result.totalCount);
            setState('ready');
          })
          .catch((cause: unknown) => {
            // An aborted request is a newer search, not a failure.
            if (controller.signal.aborted) return;
            if (!isApiError(cause)) throw cause;
            setState('error');
          }),
      query.search && query.page === 1 ? debounceMs : 0,
    );

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, attempt]);

  const pick = (row: Row) => {
    if (!pickable(row)) return;
    onPick(row);
    close();
  };

  return (
    <FormDialog
      title={title}
      description={description}
      close={close}
      className="max-w-4xl"
    >
      <FormDialogBody>
        <div className="flex flex-wrap items-center gap-form">
          <Input
            type="search"
            autoComplete="off"
            className="min-w-48 flex-1"
            aria-label={searchLabel}
            placeholder={searchLabel}
            value={query.search}
            onChange={(event) =>
              setQuery((current) => ({
                ...current,
                search: event.target.value,
                page: 1,
              }))
            }
          />
          {filter && (
            <div
              role="group"
              aria-label={filter.label}
              className="flex flex-wrap gap-2"
            >
              {filter.options.map((option) => (
                <Button
                  key={option.value}
                  type="button"
                  size="sm"
                  variant={
                    query.filter === option.value ? 'default' : 'outline'
                  }
                  aria-pressed={query.filter === option.value}
                  onClick={() =>
                    setQuery((current) => ({
                      ...current,
                      filter: option.value,
                      page: 1,
                    }))
                  }
                >
                  {option.label}
                </Button>
              ))}
            </div>
          )}
        </div>
        {state === 'error' ? (
          <Alert variant="destructive">
            <AlertDescription>
              <p>{t('contracts:listCouldNotBeLoaded')}</p>
              <Button
                type="button"
                className="mt-2"
                variant="outline"
                onClick={() => setAttempt((current) => current + 1)}
              >
                {t('common:tryAgain')}
              </Button>
            </AlertDescription>
          </Alert>
        ) : items.length === 0 ? (
          <p role="status" className="text-body text-muted-foreground">
            {state === 'loading' ? t('common:loadingData') : emptyText}
          </p>
        ) : (
          <>
            <DataTable
              data={items}
              columns={columns}
              getRowId={getId}
              onRowClick={pick}
              rowActions={(row) =>
                pickable(row) ? (
                  <TableActionButton
                    icon={Check}
                    label={t('contracts:pickValue', { v0: rowLabel(row) })}
                    tooltip={t('contracts:pick')}
                    onClick={() => pick(row)}
                  />
                ) : null
              }
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-metadata text-muted-foreground">
                {t('contracts:shownOfTotalValue', {
                  v0: items.length,
                  v1: total,
                })}
              </p>
              {items.length < total && (
                <Button
                  type="button"
                  variant="outline"
                  isLoading={state === 'loading'}
                  onClick={() =>
                    setQuery((current) => ({
                      ...current,
                      page: current.page + 1,
                    }))
                  }
                >
                  {t('contracts:showMore')}
                </Button>
              )}
            </div>
          </>
        )}
        {footer}
      </FormDialogBody>
    </FormDialog>
  );
};
