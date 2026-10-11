import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { useLocation } from 'react-router';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { getProperties } from '@/features/properties/api/properties';
import { propertyRouteContext } from '@/features/properties/lib/property-navigation';
import {
  actorQueryKey,
  useOptionalPropertyContext,
} from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { isUsersRoute } from './route-catalog';

export const PropertySwitcher = () => {
  const context = useOptionalPropertyContext();
  const { actor } = useSession();
  const location = useLocation();
  const management = propertyRouteContext(location.pathname, location.search);
  const globalUsers = isUsersRoute(location.pathname);
  const fixed =
    globalUsers ||
    management.kind === 'directory' ||
    management.kind === 'create';
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  const listId = React.useId();
  const input = { search, page, pageSize: 20 };
  const query = useQuery({
    queryKey: actorQueryKey(actor, 'properties', input),
    queryFn: ({ signal }) => getProperties(input, signal),
    enabled: Boolean(actor && context && !fixed && open),
  });
  const label =
    context?.selection.kind === 'all'
      ? 'Tất cả khu trọ'
      : context?.property
        ? `${context.property.code} · ${context.property.name}`
        : context?.status === 'empty'
          ? 'Chưa có khu trọ'
          : 'Chọn khu trọ';
  const choose = (id: string | null) => {
    context?.switchTo(id);
    setOpen(false);
  };
  if (fixed) {
    const fixedLabel =
      management.kind === 'directory'
        ? 'Khu trọ được truy cập'
        : 'Quản trị toàn hệ thống';
    return (
      <span
        aria-label={`Phạm vi: ${fixedLabel}`}
        title={fixedLabel}
        className="inline-flex min-h-11 min-w-0 flex-1 items-center rounded-control border bg-card px-2 text-xs font-medium sm:max-w-64 sm:px-3 sm:text-sm"
      >
        <span className="truncate">{fixedLabel}</span>
      </span>
    );
  }
  const selected =
    context?.selection.kind === 'property'
      ? context.selection.propertyId
      : null;
  const items = query.data?.items ?? [];
  const current = context?.property;
  const options =
    current && !items.some((item) => item.id === current.id)
      ? [current, ...items]
      : items;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          aria-label={`Phạm vi khu trọ: ${label}`}
          disabled={!context}
          className="min-h-11 min-w-0 max-w-full flex-1 justify-start sm:max-w-64"
        >
          <span className="truncate">{label}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[min(24rem,calc(100vw-2rem))] space-y-3"
        onKeyDown={(event) => {
          if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key))
            return;
          if (
            event.target instanceof HTMLInputElement &&
            ['Home', 'End'].includes(event.key)
          )
            return;
          const choices = Array.from(
            event.currentTarget.querySelectorAll<HTMLButtonElement>(
              '[role="option"]',
            ),
          );
          if (!choices.length) return;
          event.preventDefault();
          const index = choices.indexOf(
            document.activeElement as HTMLButtonElement,
          );
          const next =
            event.key === 'Home'
              ? 0
              : event.key === 'End'
                ? choices.length - 1
                : (index +
                    (event.key === 'ArrowDown' ? 1 : -1) +
                    choices.length) %
                  choices.length;
          choices[next]?.focus();
        }}
      >
        <label htmlFor={`${listId}-search`} className="grid gap-2 text-sm">
          Tìm khu trọ
          <Input
            id={`${listId}-search`}
            type="search"
            maxLength={100}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </label>
        {query.isPending && <p role="status">Đang tải khu trọ…</p>}
        {query.isError && (
          <Button variant="secondary" onClick={() => void query.refetch()}>
            Tải lại danh sách
          </Button>
        )}
        <div
          id={listId}
          role="listbox"
          aria-label="Chọn phạm vi khu trọ"
          className="max-h-64 space-y-1 overflow-y-auto"
        >
          {actor?.hasGlobalPropertyAccess && (
            <Button
              role="option"
              aria-selected={context?.selection.kind === 'all'}
              variant="ghost"
              className="min-h-11 w-full justify-start"
              onClick={() => choose(null)}
            >
              Tất cả khu trọ
            </Button>
          )}
          {options.map((item) => (
            <Button
              key={item.id}
              role="option"
              aria-selected={selected === item.id}
              variant={selected === item.id ? 'secondary' : 'ghost'}
              className="h-auto min-h-11 w-full justify-start whitespace-normal text-left"
              onClick={() => choose(item.id)}
            >
              {item.code} · {item.name}
              {item.status === 'inactive' ? ' · Ngưng hoạt động' : ''}
            </Button>
          ))}
        </div>
        {query.data?.items.length === 0 && (
          <p role="status">Không có khu trọ phù hợp.</p>
        )}
        <div className="flex items-center justify-between gap-2">
          <Button
            variant="secondary"
            disabled={page === 1 || query.isFetching}
            onClick={() => setPage(page - 1)}
          >
            Trước
          </Button>
          <span className="text-sm">Trang {page}</span>
          <Button
            variant="secondary"
            disabled={
              !query.data ||
              page * 20 >= query.data.totalCount ||
              query.isFetching
            }
            onClick={() => setPage(page + 1)}
          >
            Sau
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
};
