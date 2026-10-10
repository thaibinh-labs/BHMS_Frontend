import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'react-router';

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getProperties } from '@/features/properties/api/properties';
import {
  actorQueryKey,
  useOptionalPropertyContext,
} from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { isUsersRoute } from './route-catalog';

export const PropertySwitcher = () => {
  const context = useOptionalPropertyContext();
  const { actor } = useSession();
  const globalUsers = isUsersRoute(useLocation().pathname);
  const query = useQuery({
    queryKey: actorQueryKey(actor, 'properties', { page: 1, pageSize: 100 }),
    queryFn: ({ signal }) => getProperties({ page: 1, pageSize: 100 }, signal),
    enabled: Boolean(actor && context && !globalUsers),
  });
  const properties = query.data?.items ?? [];
  const label =
    context?.selection.kind === 'all'
      ? 'Tất cả khu trọ'
      : context?.property
        ? `${context.property.code} · ${context.property.name}`
        : context?.status === 'empty'
          ? 'Chưa có khu trọ'
          : 'Chọn khu trọ';
  const selectedValue =
    context?.selection.kind === 'all'
      ? 'all'
      : context?.property &&
          properties.some((property) => property.id === context.property?.id)
        ? context.property.id
        : undefined;
  const select = (value: string) => {
    context?.switchTo(value === 'all' ? null : value);
  };
  if (globalUsers)
    return (
      <span
        aria-label="Phạm vi: Quản trị toàn hệ thống"
        title="Quản trị toàn hệ thống"
        className="inline-flex min-h-11 min-w-0 flex-1 items-center rounded-control border bg-card px-2 text-xs font-medium sm:max-w-64 sm:px-3 sm:text-sm"
      >
        <span className="truncate sm:hidden">Toàn hệ thống</span>
        <span className="hidden truncate sm:inline">
          Quản trị toàn hệ thống
        </span>
      </span>
    );
  return (
    <Select
      disabled={!context}
      onValueChange={select}
      value={selectedValue ?? ''}
    >
      <SelectTrigger
        aria-label={`Phạm vi khu trọ: ${label}`}
        className="min-h-11 min-w-0 max-w-full flex-1 sm:max-w-64 [&>span]:truncate [&>svg]:shrink-0"
      >
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        {actor?.hasGlobalPropertyAccess && (
          <>
            <SelectGroup>
              <SelectItem value="all">Tất cả khu trọ</SelectItem>
            </SelectGroup>
            <SelectSeparator />
          </>
        )}
        <SelectGroup>
          {query.isPending && (
            <SelectItem disabled value="loading">
              Đang tải khu trọ…
            </SelectItem>
          )}
          {query.isError && (
            <SelectItem disabled value="error">
              Không thể tải khu trọ.
            </SelectItem>
          )}
          {properties.map((property) => (
            <SelectItem key={property.id} value={property.id}>
              {property.code} · {property.name}
            </SelectItem>
          ))}
          {!query.isPending && !query.isError && properties.length === 0 && (
            <SelectItem disabled value="empty">
              Không có khu trọ.
            </SelectItem>
          )}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
};
