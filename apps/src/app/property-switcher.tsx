import { useQuery } from '@tanstack/react-query';
import { Check, ChevronDown } from 'lucide-react';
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
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { getProperties } from '@/features/properties/api/properties';
import { propertyKeys } from '@/features/properties/api/property-keys';
import { propertyRouteContext } from '@/features/properties/navigation/property-route-context';
import { useTranslate } from '@/lib/i18n/instance';
import { useOptionalPropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { isUsersRoute } from './route-catalog';

const phoneQuery = '(max-width: 639px)';
const usePhone = () =>
  React.useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia?.(phoneQuery);
      media?.addEventListener('change', onChange);

      return () => media?.removeEventListener('change', onChange);
    },
    () => window.matchMedia?.(phoneQuery).matches ?? false,
  );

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
  const phone = usePhone();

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

  const feedback = (
    <>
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
    </>
  );
  const choices = [
    ...(actor?.hasGlobalPropertyAccess
      ? [{ value: 'all', text: t('common:allProperties') }]
      : []),
    ...options.map((item) => ({
      value: item.id,
      text: `${item.code} · ${item.name}${item.status === 'inactive' ? t('app:inactive') : ''}`,
    })),
  ];
  const value = selected ?? (context?.selection.kind === 'all' ? 'all' : '');
  const pick = (next: string) => choose(next === 'all' ? null : next);
  const triggerProps = {
    'aria-label': t('app:propertyScopeValue', { v0: label }),
    'aria-describedby':
      query.isError || (open && (query.isPending || !options.length))
        ? feedbackId
        : undefined,
  };

  return (
    <div className="min-w-0 max-w-full flex-1 sm:max-w-64">
      {phone ? (
        // A phone picks from a bottom sheet: full-width rows within thumb reach.
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            {...triggerProps}
            disabled={!context}
            className="flex min-h-11 max-w-full items-center gap-1 rounded-control px-2 text-body font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="truncate">{label}</span>
            <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
          </SheetTrigger>
          <SheetContent
            side="bottom"
            aria-describedby={undefined}
            closeLabel={t('common:close')}
            className="flex max-h-[70dvh] flex-col rounded-t-overlay"
          >
            <SheetHeader>
              <SheetTitle>{t('common:selectProperty')}</SheetTitle>
            </SheetHeader>
            <div className="overflow-y-auto">
              {feedback}
              <ul>
                {choices.map((choice) => (
                  <li key={choice.value}>
                    <button
                      type="button"
                      aria-current={choice.value === value || undefined}
                      onClick={() => pick(choice.value)}
                      className="flex min-h-11 w-full items-center justify-between gap-2 rounded-control px-3 py-2 text-left text-body [overflow-wrap:anywhere] hover:bg-muted aria-[current]:bg-muted aria-[current]:font-medium"
                    >
                      {choice.text}
                      {choice.value === value && (
                        <Check aria-hidden="true" className="size-4 shrink-0" />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
              {query.isError && (
                <Button action="reload" onClick={() => void query.refetch()} />
              )}
            </div>
          </SheetContent>
        </Sheet>
      ) : (
        <Select
          open={open}
          onOpenChange={setOpen}
          value={value}
          onValueChange={pick}
          disabled={!context}
        >
          <SelectTrigger
            {...triggerProps}
            className="min-h-11 min-w-0 gap-2 border-transparent bg-transparent font-medium shadow-none hover:bg-muted [&>span]:truncate"
          >
            <SelectValue placeholder={label}>{label}</SelectValue>
          </SelectTrigger>
          <SelectContent className="max-w-[calc(100vw-2rem)]">
            {feedback}
            {choices.map((choice) => (
              <SelectItem key={choice.value} value={choice.value}>
                {choice.text}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {!phone && query.isError && (
        <div id={feedbackId} className="text-sm">
          <p role="status">{t('app:couldNotLoadProperties')}</p>
          <Button action="reload" onClick={() => void query.refetch()} />
        </div>
      )}
    </div>
  );
};
