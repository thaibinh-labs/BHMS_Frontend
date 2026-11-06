/* eslint-disable jsx-a11y/label-has-associated-control */
import { X } from 'lucide-react';
import * as React from 'react';
import { useSearchParams } from 'react-router';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export type FilterOption = { label: string; value: string };
export type OperationalFiltersProps = {
  keyword?: boolean;
  propertyOptions?: readonly FilterOption[];
  statusOptions?: readonly FilterOption[];
  dateRange?: boolean;
};

export const operationalFilterKeys = [
  'q',
  'propertyId',
  'status',
  'from',
  'to',
] as const;

const updateParam = (params: URLSearchParams, key: string, value?: string) => {
  if (value) params.set(key, value);
  else params.delete(key);
  params.delete('page');

  return params;
};

export const clearOperationalFilters = (
  params: URLSearchParams,
  clearProperty: boolean,
) => {
  operationalFilterKeys
    .filter((key) => clearProperty || key !== 'propertyId')
    .forEach((key) => params.delete(key));
  params.delete('page');

  return params;
};

export const OperationalFilters = ({
  keyword = false,
  propertyOptions,
  statusOptions,
  dateRange = false,
}: OperationalFiltersProps) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCount = operationalFilterKeys.filter((key) =>
    searchParams.has(key),
  ).length;
  const setValue = (key: string, value?: string) =>
    setSearchParams((current) =>
      updateParam(new URLSearchParams(current), key, value),
    );

  return (
    <section
      aria-label="Bộ lọc"
      className="flex flex-wrap items-end gap-toolbar rounded-card border bg-card p-card"
    >
      {keyword && (
        <label className="grid gap-1 text-sm font-medium">
          Từ khóa
          <Input
            value={searchParams.get('q') ?? ''}
            onChange={(event) => setValue('q', event.target.value)}
            placeholder="Tìm kiếm"
          />
        </label>
      )}
      {propertyOptions && (
        <label className="grid gap-1 text-sm font-medium">
          Khu trọ
          <Select
            value={searchParams.get('propertyId') ?? ''}
            onValueChange={(value) => setValue('propertyId', value)}
          >
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Tất cả khu trọ" />
            </SelectTrigger>
            <SelectContent>
              {propertyOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      )}
      {statusOptions && (
        <label className="grid gap-1 text-sm font-medium">
          Trạng thái
          <Select
            value={searchParams.get('status') ?? ''}
            onValueChange={(value) => setValue('status', value)}
          >
            <SelectTrigger className="w-44">
              <SelectValue placeholder="Tất cả trạng thái" />
            </SelectTrigger>
            <SelectContent>
              {statusOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      )}
      {dateRange && (
        <>
          <label className="grid gap-1 text-sm font-medium">
            Từ ngày
            <Input
              type="date"
              value={searchParams.get('from') ?? ''}
              onChange={(event) => setValue('from', event.target.value)}
            />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Đến ngày
            <Input
              type="date"
              value={searchParams.get('to') ?? ''}
              onChange={(event) => setValue('to', event.target.value)}
            />
          </label>
        </>
      )}
      {activeCount > 0 && (
        <Button
          type="button"
          variant="ghost"
          onClick={() =>
            setSearchParams((current) =>
              clearOperationalFilters(
                new URLSearchParams(current),
                Boolean(propertyOptions),
              ),
            )
          }
        >
          <X className="mr-1 size-4" />
          Xóa bộ lọc ({activeCount})
        </Button>
      )}
    </section>
  );
};
