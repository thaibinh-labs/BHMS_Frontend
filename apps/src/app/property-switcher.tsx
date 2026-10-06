import { useQuery } from '@tanstack/react-query';
import { Check, ChevronDown } from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { getProperties } from '@/features/properties/api/properties';
import {
  actorQueryKey,
  useOptionalPropertyContext,
} from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

const focusPropertyOption = (event: React.KeyboardEvent<HTMLButtonElement>) => {
  const options = Array.from(
    event.currentTarget.parentElement!.querySelectorAll<HTMLButtonElement>(
      '[data-property-option]',
    ),
  );
  const current = options.indexOf(event.currentTarget);
  let next = current;
  if (event.key === 'ArrowDown') next = (current + 1) % options.length;
  else if (event.key === 'ArrowUp')
    next = (current - 1 + options.length) % options.length;
  else if (event.key === 'Home') next = 0;
  else if (event.key === 'End') next = options.length - 1;
  else return;
  event.preventDefault();
  options[next]?.focus();
};

export const PropertySwitcher = () => {
  const context = useOptionalPropertyContext();
  const { actor } = useSession();
  const [open, setOpen] = React.useState(false);
  const [input, setInput] = React.useState('');
  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(1);
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(input.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [input]);
  const query = useQuery({
    queryKey: actorQueryKey(actor, 'properties', {
      search,
      page,
      pageSize: 20,
    }),
    queryFn: ({ signal }) =>
      getProperties({ search, page, pageSize: 20 }, signal),
    enabled: Boolean(open && actor && context),
  });
  const label =
    context?.selection.kind === 'all'
      ? 'Tất cả khu trọ'
      : context?.property
        ? `${context.property.code} · ${context.property.name}`
        : context?.status === 'empty'
          ? 'Chưa có khu trọ'
          : 'Chọn khu trọ';
  const select = (id: string | null) => {
    context?.switchTo(id);
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          disabled={!context}
          aria-label={`Phạm vi khu trọ: ${label}`}
          className="min-h-11 min-w-0 max-w-full flex-1 sm:max-w-64 [&>span]:flex [&>span]:min-w-0 [&>span]:items-center [&>span]:gap-2"
        >
          <span className="truncate">{label}</span>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[min(22rem,calc(100vw-2rem))] space-y-3"
        aria-label="Chọn phạm vi khu trọ"
      >
        <Input
          aria-label="Tìm khu trọ theo mã hoặc tên"
          maxLength={100}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              event.currentTarget.parentElement
                ?.querySelector<HTMLButtonElement>('[data-property-option]')
                ?.focus();
            }
          }}
        />
        <div
          className="max-h-64 space-y-1 overflow-y-auto"
          role="group"
          aria-label="Khu trọ được phép truy cập"
        >
          {actor?.hasGlobalPropertyAccess && (
            <Button
              data-property-option
              onKeyDown={focusPropertyOption}
              className="min-h-11 w-full justify-start"
              variant="ghost"
              aria-pressed={context?.selection.kind === 'all'}
              onClick={() => select(null)}
            >
              Tất cả khu trọ
            </Button>
          )}
          {query.isPending && (
            <p role="status" className="text-sm">
              Đang tải khu trọ…
            </p>
          )}
          {query.isError && (
            <div role="alert">
              <p>Không thể tải khu trọ.</p>
              <Button variant="outline" onClick={() => void query.refetch()}>
                Thử lại
              </Button>
            </div>
          )}
          {query.data?.items.map((property) => (
            <Button
              key={property.id}
              data-property-option
              onKeyDown={focusPropertyOption}
              variant="ghost"
              className="min-h-11 w-full justify-start [&>span]:min-w-0"
              aria-pressed={context?.property?.id === property.id}
              onClick={() => select(property.id)}
            >
              <span className="truncate">
                {property.code} · {property.name}
              </span>
              {context?.property?.id === property.id && (
                <Check aria-hidden="true" className="size-4 shrink-0" />
              )}
            </Button>
          ))}
          {query.data?.items.length === 0 && (
            <p className="text-sm" role="status">
              Không có khu trọ phù hợp.
            </p>
          )}
        </div>
        <div className="flex items-center justify-between gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 1 || query.isFetching}
            onClick={() => setPage((value) => value - 1)}
          >
            Trước
          </Button>
          <span className="text-sm">Trang {page}</span>
          <Button
            variant="outline"
            size="sm"
            disabled={
              !query.data ||
              page * 20 >= query.data.totalCount ||
              query.isFetching
            }
            onClick={() => setPage((value) => value + 1)}
          >
            Sau
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
};
