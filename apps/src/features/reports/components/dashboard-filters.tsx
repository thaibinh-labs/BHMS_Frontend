import { Building2, RefreshCw } from 'lucide-react';

import { FilterDate } from '@/components/data-display';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { SegmentedControl } from '@/components/ui/segmented-control';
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

  const range = periodRange(filters, businessToday());

  return (
    <div className="space-y-2">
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
        <SegmentedControl
          compact
          className="w-full sm:w-auto"
          legend={t('reports:period')}
          name="report-period"
          value={filters.period}
          options={periodValues.map((value) => ({
            value,
            label: t(periodLabel[value]),
          }))}
          onChange={(period) => onChange({ period })}
        />
        {filters.period === 'custom' && (
          <div className="grid w-full grid-cols-[repeat(auto-fit,minmax(10.5rem,1fr))] gap-2 sm:flex sm:w-auto sm:items-center">
            <FilterDate
              label={t('reports:fromDate')}
              hideLabel
              name="from"
              value={filters.from}
              onChange={(from) => onChange({ from })}
            />
            <span
              aria-hidden="true"
              className="hidden text-muted-foreground sm:inline"
            >
              –
            </span>
            <FilterDate
              label={t('reports:toDate')}
              hideLabel
              name="to"
              value={filters.to}
              onChange={(to) => onChange({ to })}
            />
          </div>
        )}
        {showCompare && (
          <label className="flex h-control cursor-pointer items-center gap-2 text-body">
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
      {filters.period !== 'custom' && range && (
        <p className="text-metadata text-muted-foreground">
          {formatDay(range.from)} – {formatDay(range.to)}
        </p>
      )}
    </div>
  );
};
