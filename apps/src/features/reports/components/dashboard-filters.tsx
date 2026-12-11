import { Building2, CalendarDays, ChevronDown, RefreshCw } from 'lucide-react';
import { useId, useState } from 'react';

import { FilterDate } from '@/components/data-display';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { businessToday, businessTimeZone } from '@/lib/business-date';
import { formatDateTime, formatDay } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';

import { periodRange } from '../lib/period';
import { periodValues, type ReportFilters } from '../lib/report-filters';

export type PropertyOption = { id: string; code: string; name: string };

const periodLabel = {
  'this-month': 'reports:thisMonth',
  'last-month': 'reports:lastMonth',
  '3-months': 'reports:threeMonths',
  custom: 'reports:customPeriod',
} as const;

/** The chosen period as a button that shows its name and real days; the choices open in a popover. */
const PeriodPicker = ({
  filters,
  onChange,
}: {
  filters: ReportFilters;
  onChange: (patch: Partial<ReportFilters>) => void;
}) => {
  const t = useTranslate();
  const name = useId();
  const [open, setOpen] = useState(false);
  const range = periodRange(filters, businessToday());
  const days = range
    ? `${formatDay(range.from)} – ${formatDay(range.to)}`
    : t('reports:pickDates');

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="secondary"
          icon={<CalendarDays aria-hidden="true" className="size-4" />}
          aria-label={`${t('reports:period')}: ${t(periodLabel[filters.period])}, ${days}`}
        >
          <span className="font-medium">{t(periodLabel[filters.period])}</span>
          <span className="text-muted-foreground">{days}</span>
          <ChevronDown aria-hidden="true" className="size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 space-y-3">
        <fieldset className="space-y-1">
          <legend className="sr-only">{t('reports:period')}</legend>
          {periodValues.map((value) => (
            <label
              key={value}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-control px-2 text-body hover:bg-muted has-[:checked]:font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
            >
              <input
                type="radio"
                name={name}
                value={value}
                checked={filters.period === value}
                onChange={() => {
                  onChange({ period: value });
                  if (value !== 'custom') setOpen(false);
                }}
                className="size-4 accent-primary"
              />
              {t(periodLabel[value])}
            </label>
          ))}
        </fieldset>
        {filters.period === 'custom' && (
          <div className="grid gap-3 border-t pt-3">
            <FilterDate
              label={t('reports:fromDate')}
              name="from"
              value={filters.from}
              onChange={(from) => onChange({ from })}
            />
            <FilterDate
              label={t('reports:toDate')}
              name="to"
              value={filters.to}
              onChange={(to) => onChange({ to })}
            />
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
};

/** Property selection, period, compare toggle and the freshness time with refresh. */
export const DashboardFilters = ({
  filters,
  onChange,
  properties,
  generatedAt,
  fetching,
  onRefresh,
  showCompare = true,
}: {
  filters: ReportFilters;
  onChange: (patch: Partial<ReportFilters>) => void;
  /** The Properties the actor can reach; the selector is absent when there are none to pick. */
  properties: readonly PropertyOption[];
  generatedAt?: string;
  fetching: boolean;
  onRefresh: () => void;
  showCompare?: boolean;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const selected = new Set(filters.propertyIds);
  const summary =
    selected.size === 0
      ? t('reports:allPropertiesCount', { v0: properties.length })
      : selected.size === 1
        ? properties.find((property) => selected.has(property.id))?.name ??
          t('reports:somePropertiesOf', { v0: 1, v1: properties.length })
        : t('reports:somePropertiesOf', {
            v0: selected.size,
            v1: properties.length,
          });

  const toggle = (id: string, on: boolean) => {
    const next = new Set(selected);
    if (on) next.add(id);
    else next.delete(id);
    // Picking every Property is the same as picking none, so the URL stays short.
    onChange({
      propertyIds: next.size === properties.length ? [] : [...next].sort(),
    });
  };

  return (
    <div
      role="group"
      aria-label={t('reports:reportFilters')}
      className="flex flex-wrap items-center gap-toolbar"
    >
      {properties.length > 1 && (
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="secondary"
              icon={<Building2 aria-hidden="true" className="size-4" />}
              aria-label={`${t('reports:property')}: ${summary}`}
            >
              {summary}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="space-y-2">
            <label className="flex items-center gap-2 text-body font-medium">
              <Checkbox
                checked={selected.size === 0}
                onCheckedChange={() => onChange({ propertyIds: [] })}
              />
              {t('reports:selectAllProperties')}
            </label>
            {properties.map((property) => (
              <label
                key={property.id}
                className="flex items-center gap-2 text-body"
              >
                <Checkbox
                  checked={selected.size === 0 || selected.has(property.id)}
                  onCheckedChange={(on) => {
                    if (selected.size === 0)
                      onChange({
                        propertyIds: properties
                          .filter((item) => item.id !== property.id)
                          .map((item) => item.id)
                          .sort(),
                      });
                    else toggle(property.id, on === true);
                  }}
                />
                {property.name}
              </label>
            ))}
          </PopoverContent>
        </Popover>
      )}
      <PeriodPicker filters={filters} onChange={onChange} />
      {showCompare && (
        <label className="flex h-control cursor-pointer items-center gap-2 rounded-control border border-input bg-card px-3.5 text-body hover:bg-secondary has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring">
          <Checkbox
            className="mt-0"
            checked={filters.compare}
            onCheckedChange={(on) => onChange({ compare: on === true })}
          />
          {t('reports:compareWithPrevious')}
        </label>
      )}
      <div className="ml-auto flex items-center gap-2 text-metadata text-muted-foreground">
        {generatedAt && (
          <time dateTime={generatedAt}>
            {t('reports:updatedAt', {
              v0: formatDateTime(generatedAt, language, {
                hour: '2-digit',
                minute: '2-digit',
                timeZone: businessTimeZone,
              }),
            })}
          </time>
        )}
        <Button
          variant="tertiary"
          size="icon"
          onClick={onRefresh}
          disabled={fetching}
          aria-label={t(fetching ? 'reports:refreshing' : 'reports:refresh')}
        >
          <RefreshCw className={fetching ? 'animate-spin' : undefined} />
        </Button>
      </div>
    </div>
  );
};
