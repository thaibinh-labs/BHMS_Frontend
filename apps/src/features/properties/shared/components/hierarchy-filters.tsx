import { FilterX, Search } from 'lucide-react';
import { useId, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { HierarchyFilterModel } from '@/features/properties/shared/lib/control-models';

export const HierarchyFilters = ({
  filters,
  label,
  compact = false,
  children,
}: {
  filters: HierarchyFilterModel;
  label: string;
  compact?: boolean;
  children?: ReactNode;
}) => {
  const id = useId();
  const status = (
    <label
      className="grid min-w-0 gap-2 text-sm sm:w-56"
      htmlFor={`${id}-status`}
    >
      <span className={compact ? 'sr-only' : undefined}>Trạng thái</span>
      <Select
        value={filters.input.status ?? 'all'}
        onValueChange={(value) => {
          filters.update('status', value === 'all' ? '' : value);
        }}
      >
        <SelectTrigger id={`${id}-status`} className="min-h-11">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Tất cả trạng thái</SelectItem>
          <SelectItem value="active">Hoạt động</SelectItem>
          <SelectItem value="inactive">Ngưng hoạt động</SelectItem>
        </SelectContent>
      </Select>
    </label>
  );
  const reset = (filters.active || filters.searchDraft) && (
    <Button
      variant={compact ? 'ghost' : 'secondary'}
      className="min-h-11"
      onClick={filters.reset}
    >
      <FilterX className="size-4" aria-hidden="true" />
      Xóa bộ lọc
    </Button>
  );
  const input = (
    <Input
      id={`${id}-search`}
      className={`min-h-11 ${compact ? 'pl-9' : ''}`}
      type="search"
      placeholder={compact ? `Tìm ${label}` : undefined}
      maxLength={100}
      value={filters.searchDraft}
      onChange={(event) => filters.changeSearch(event.target.value)}
      onCompositionStart={filters.compositionStart}
      onCompositionEnd={(event) =>
        filters.compositionEnd(event.currentTarget.value)
      }
    />
  );
  if (compact)
    return (
      <div
        role="group"
        aria-label={`Bộ lọc ${label}`}
        className="flex min-w-0 flex-wrap items-center gap-2"
      >
        <div className="relative min-w-0 flex-1 basis-48 sm:max-w-md">
          <label className="sr-only" htmlFor={`${id}-search`}>
            Tìm {label}
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground"
            aria-hidden="true"
          />
          {input}
        </div>
        {status}
        {reset}
        {children && (
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {children}
          </div>
        )}
      </div>
    );

  return (
    <div
      role="group"
      aria-label={`Bộ lọc ${label}`}
      className="grid gap-3 sm:flex sm:flex-wrap sm:items-end"
    >
      <label
        className="grid min-w-0 gap-2 text-sm sm:w-72"
        htmlFor={`${id}-search`}
      >
        Tìm {label}
        {input}
      </label>
      {status}
      {reset}
      {children}
    </div>
  );
};
