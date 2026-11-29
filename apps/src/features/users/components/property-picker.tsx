import { useQuery } from '@tanstack/react-query';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  getProperties,
  getProperty,
  propertyKeys,
} from '@/features/properties/access-reads';
import { useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

export const PropertyPicker = ({
  value,
  onChange,
  disabled,
  id,
  invalid,
  describedBy,
  excludedIds = [],
  placeholder,
}: {
  value: string;
  onChange: (id: string, label?: string) => void;
  disabled: boolean;
  id: string;
  invalid?: boolean;
  describedBy?: string;
  excludedIds?: readonly string[];
  /** Shown while no Property is chosen. */
  placeholder?: string;
}) => {
  const t = useTranslate();
  const { actor } = useSession();

  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(1);

  const property = useQuery({
    queryKey: propertyKeys.property(actor, value),
    queryFn: ({ signal }) => getProperty(value, signal),
    enabled: Boolean(value),
  });
  const query = useQuery({
    queryKey: propertyKeys.properties(actor, {
      search,
      page,
      pageSize: 20,
      status: 'active',
    }),
    queryFn: ({ signal }) =>
      getProperties({ search, page, pageSize: 20, status: 'active' }, signal),
    enabled: open,
  });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          type="button"
          variant="outline"
          disabled={disabled}
          className="min-h-11 w-full justify-start [&>span]:truncate"
        >
          {property.data
            ? `${property.data.code} · ${property.data.name}`
            : value || (placeholder ?? t('common:selectProperty'))}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[min(24rem,calc(100vw-2rem))] space-y-3"
        align="start"
      >
        <Input
          aria-label={t('users:findAPropertyToAssignAccess')}
          maxLength={100}
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
        />
        <div className="max-h-64 space-y-1 overflow-y-auto">
          {query.isPending && (
            <p role="status">{t('common:loadingProperties')}</p>
          )}
          {query.isError && (
            <div>
              <Button variant="outline" onClick={() => void query.refetch()}>
                {t('common:tryAgain')}
              </Button>
            </div>
          )}
          {query.data?.items.map((item) => (
            <Button
              type="button"
              key={item.id}
              className="min-h-11 w-full justify-start [&>span]:truncate"
              variant="ghost"
              disabled={excludedIds.includes(item.id) && item.id !== value}
              onClick={() => {
                onChange(item.id, `${item.code} · ${item.name}`);
                setOpen(false);
              }}
            >
              {item.code} · {item.name}
              {excludedIds.includes(item.id) && item.id !== value
                ? t('users:selected')
                : ''}
            </Button>
          ))}
          {query.data?.items.length === 0 && (
            <p role="status">{t('users:noMatchingProperties')}</p>
          )}
        </div>
        <div className="flex justify-between gap-2">
          <Button
            variant="outline"
            disabled={page === 1 || query.isFetching}
            onClick={() => setPage(page - 1)}
          >
            {t('common:previous')}
          </Button>
          <span className="text-sm">
            {t('common:pageNumber', { v0: page })}
          </span>
          <Button
            variant="outline"
            disabled={
              !query.data ||
              page * 20 >= query.data.totalCount ||
              query.isFetching
            }
            onClick={() => setPage(page + 1)}
          >
            {t('common:next')}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
};
