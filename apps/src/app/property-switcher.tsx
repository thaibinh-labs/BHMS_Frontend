import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { useLocation } from 'react-router';

import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getProperties } from '@/features/properties/api/properties';
import { propertyKeys } from '@/features/properties/api/property-keys';
import { propertyRouteContext } from '@/features/properties/navigation/property-route-context';
import { useTranslate } from '@/lib/i18n/instance';
import { useOptionalPropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { isUsersRoute } from './route-catalog';

export const PropertySwitcher = () => {
  const t = useTranslate();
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
  const feedbackId = React.useId();

  const query = useQuery({
    queryKey: propertyKeys.propertyOptions(actor),
    queryFn: async ({ signal }) => {
      const first = await getProperties({ page: 1, pageSize: 100 }, signal);
      const items = [...first.items];

      for (let page = 2; (page - 1) * 100 < first.totalCount; page++) {
        const next = await getProperties({ page, pageSize: 100 }, signal);
        items.push(...next.items);
      }

      return [...new Map(items.map((item) => [item.id, item])).values()];
    },
    enabled: Boolean(actor && context && !fixed && open),
  });

  const label =
    context?.selection.kind === 'all'
      ? t('common:allProperties')
      : context?.property
        ? `${context.property.code} · ${context.property.name}`
        : context?.status === 'empty'
          ? t('common:noPropertiesYet')
          : t('common:selectProperty');

  const choose = (id: string | null) => {
    context?.switchTo(id);
    setOpen(false);
  };

  if (fixed) {
    const fixedLabel =
      management.kind === 'directory'
        ? t('app:accessibleProperties')
        : t('common:systemAdministration');

    return (
      <span
        aria-label={t('app:scopeValue', { v0: fixedLabel })}
        title={fixedLabel}
        className="inline-flex min-h-11 min-w-0 flex-1 items-center rounded-control px-2 text-xs font-medium sm:max-w-64 sm:px-3 sm:text-sm"
      >
        <span className="truncate">{fixedLabel}</span>
      </span>
    );
  }

  const selected =
    context?.selection.kind === 'property'
      ? context.selection.propertyId
      : null;
  const items = query.data ?? [];
  const current = context?.property;
  const options =
    current && !items.some((item) => item.id === current.id)
      ? [current, ...items]
      : items;

  return (
    <div className="min-w-0 max-w-full flex-1 sm:max-w-64">
      <Select
        open={open}
        onOpenChange={setOpen}
        value={selected ?? (context?.selection.kind === 'all' ? 'all' : '')}
        onValueChange={(value) => choose(value === 'all' ? null : value)}
        disabled={!context}
      >
        <SelectTrigger
          aria-label={t('app:propertyScopeValue', { v0: label })}
          aria-describedby={
            query.isError || (open && (query.isPending || !options.length))
              ? feedbackId
              : undefined
          }
          className="min-h-11 min-w-0 gap-2 border-transparent bg-transparent font-medium shadow-none hover:bg-muted [&>span]:truncate"
        >
          <SelectValue placeholder={label}>{label}</SelectValue>
        </SelectTrigger>
        <SelectContent className="max-w-[calc(100vw-2rem)]">
          {query.isPending && (
            <p id={feedbackId} role="status" className="px-3 py-2 text-sm">
              {t('common:loadingProperties')}
            </p>
          )}
          {query.isError && (
            <p role="status" className="px-3 py-2 text-sm">
              {t('app:couldNotLoadPropertiesCloseTheListToRetry')}
            </p>
          )}
          {query.isSuccess && !options.length && (
            <p id={feedbackId} role="status" className="px-3 py-2 text-sm">
              {t('app:noPropertiesYet')}
            </p>
          )}
          {actor?.hasGlobalPropertyAccess && (
            <SelectItem value="all">{t('common:allProperties')}</SelectItem>
          )}
          {options.map((item) => (
            <SelectItem key={item.id} value={item.id}>
              {item.code} · {item.name}
              {item.status === 'inactive' ? t('app:inactive') : ''}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {query.isError && (
        <div id={feedbackId} className="text-sm">
          <p role="status">{t('app:couldNotLoadProperties')}</p>
          <Button variant="secondary" onClick={() => void query.refetch()}>
            {t('app:reloadList')}
          </Button>
        </div>
      )}
    </div>
  );
};
