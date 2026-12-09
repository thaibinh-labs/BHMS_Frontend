import * as React from 'react';

import { FilterBar, FilterField } from '@/components/data-display';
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
    <FilterField label={text}>
      <Input
        id={`tenant-search-${name}`}
        maxLength={maxLength}
        autoComplete="off"
        value={search.draft[name]}
        onChange={(event) => search.setField(name, event.target.value)}
        {...props}
      />
    </FilterField>
  );

  return (
    <FilterBar
      label={label}
      filtered={search.filtered}
      error={search.phoneError}
      errorId="tenant-search-phone-error"
      {...search.composition}
      onSubmit={search.submit}
      onClear={search.clear}
    >
      {field('fullName', t('tenants:fullName'), 200)}
      {field('phone', t('tenants:phone'), 50, {
        type: 'tel',
        'aria-invalid': Boolean(search.phoneError),
        'aria-describedby': 'tenant-search-phone-error',
      })}
      {canSearchDocument &&
        field('documentNumber', t('tenants:documentNumber'), 100)}
    </FilterBar>
  );
};
