import { FilterX } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import type { useHierarchyFilters } from '../hooks/use-hierarchy-filters';

export const HierarchyFilters = ({
  filters,
  label,
}: {
  filters: ReturnType<typeof useHierarchyFilters>;
  label: string;
}) => (
  <div className="grid gap-3 sm:flex sm:flex-wrap sm:items-end">
    <label
      className="grid min-w-0 gap-2 text-sm sm:w-72"
      htmlFor="hierarchy-search"
    >
      Tìm {label}
      <Input
        id="hierarchy-search"
        className="min-h-11"
        type="search"
        maxLength={100}
        value={filters.searchDraft}
        onChange={(event) => filters.changeSearch(event.target.value)}
        onCompositionStart={filters.compositionStart}
        onCompositionEnd={(event) =>
          filters.compositionEnd(event.currentTarget.value)
        }
      />
    </label>
    <label
      className="grid min-w-0 gap-2 text-sm sm:w-56"
      htmlFor="hierarchy-status"
    >
      Trạng thái
      <Select
        value={filters.input.status ?? 'all'}
        onValueChange={(value) =>
          filters.update('status', value === 'all' ? '' : value)
        }
      >
        <SelectTrigger id="hierarchy-status" className="min-h-11">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Tất cả trạng thái</SelectItem>
          <SelectItem value="active">Hoạt động</SelectItem>
          <SelectItem value="inactive">Ngưng hoạt động</SelectItem>
        </SelectContent>
      </Select>
    </label>
    {(filters.active || filters.searchDraft) && (
      <Button variant="secondary" className="min-h-11" onClick={filters.reset}>
        <FilterX className="size-4" aria-hidden="true" />
        Xóa bộ lọc
      </Button>
    )}
  </div>
);
