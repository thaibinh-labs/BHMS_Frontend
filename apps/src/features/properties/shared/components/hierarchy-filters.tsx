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
import { useTranslate } from '@/lib/i18n/instance';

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
  const t = useTranslate();

  const id = useId();

  const status = (
    <label
      className="grid min-w-0 gap-2 text-body font-medium sm:w-56"
      htmlFor={`${id}-status`}
    >
      <span className={compact ? 'sr-only' : undefined}>
        {t('common:status')}
      </span>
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
          <SelectItem value="all">{t('common:allStatuses')}</SelectItem>
          <SelectItem value="active">{t('common:active')}</SelectItem>
          <SelectItem value="inactive">{t('common:inactive')}</SelectItem>
        </SelectContent>
      </Select>
    </label>
  );
  const reset = (filters.active || filters.searchDraft) && (
    <Button
      variant={compact ? 'tertiary' : 'secondary'}
      className="min-h-11"
      onClick={filters.reset}
    >
      <FilterX className="size-4" aria-hidden="true" />
      {t('common:clearFilters2')}
    </Button>
  );
  const input = (
    <Input
      id={`${id}-search`}
      className={`min-h-11 ${compact ? 'pl-9' : ''}`}
      type="search"
      placeholder={compact ? t('common:searchValue', { v0: label }) : undefined}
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
        aria-label={t('properties:valueFilters', { v0: label })}
        className="flex min-w-0 flex-wrap items-center gap-2"
      >
        <div className="relative min-w-0 flex-1 basis-48 sm:max-w-md">
          <label className="sr-only" htmlFor={`${id}-search`}>
            {t('properties:findValue', { v0: label })}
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
      aria-label={t('properties:valueFilters', { v0: label })}
      className="grid gap-3 sm:flex sm:flex-wrap sm:items-end"
    >
      <label
        className="grid min-w-0 gap-2 text-body font-medium sm:w-72"
        htmlFor={`${id}-search`}
      >
        {t('properties:findValue', { v0: label })}
        {input}
      </label>
      {status}
      {reset}
      {children}
    </div>
  );
};
