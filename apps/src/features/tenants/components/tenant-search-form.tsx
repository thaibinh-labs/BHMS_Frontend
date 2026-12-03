import * as React from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTranslate } from '@/lib/i18n/instance';

import type {
  TenantSearchDraft,
  TenantSearchState,
} from '../hooks/use-tenant-search';

/** The search criteria shared by the Tenant list and the link page. */
export const TenantSearchForm = ({
  search,
  canSearchDocument,
  label,
}: {
  search: TenantSearchState;
  canSearchDocument: boolean;
  label: string;
}) => {
  const t = useTranslate();

  const field = (
    name: keyof TenantSearchDraft,
    text: string,
    maxLength: number,
    props: React.ComponentProps<typeof Input> = {},
  ) => (
    <label
      htmlFor={`tenant-search-${name}`}
      className="grid min-w-0 flex-1 gap-2 text-sm sm:min-w-48"
    >
      {text}
      <Input
        id={`tenant-search-${name}`}
        maxLength={maxLength}
        autoComplete="off"
        value={search.draft[name]}
        onChange={(event) => search.setField(name, event.target.value)}
        {...props}
      />
    </label>
  );

  return (
    <form
      role="search"
      aria-label={label}
      className="flex min-w-0 flex-wrap items-end gap-toolbar"
      {...search.composition}
      onSubmit={(event) => {
        event.preventDefault();
        search.submit();
      }}
    >
      {field('fullName', t('tenants:fullName'), 200)}
      {field('phone', t('tenants:phone'), 50, {
        type: 'tel',
        'aria-invalid': Boolean(search.phoneError),
        'aria-describedby': 'tenant-search-phone-error',
      })}
      {canSearchDocument &&
        field('documentNumber', t('tenants:documentNumber'), 100)}
      <Button action="search" type="submit" />
      {search.filtered && (
        <Button
          action="clearFilters"
          type="button"
          variant="secondary"
          onClick={search.clear}
        >
          {t('tenants:clearSearch')}
        </Button>
      )}
      <p
        id="tenant-search-phone-error"
        role={search.phoneError ? 'alert' : undefined}
        className="w-full text-body font-medium text-destructive-text empty:hidden"
      >
        {search.phoneError}
      </p>
    </form>
  );
};
