import { UserPlus } from 'lucide-react';
import * as React from 'react';

import { SearchableSelect } from '@/components/ui/searchable-select';
import {
  searchTenants,
  type TenantSummary,
} from '@/features/tenants/tenant-reads';
import { isApiError } from '@/lib/api-error';
import { useTranslate } from '@/lib/i18n/instance';
import { phoneDigitCount } from '@/lib/validation-rules';

const pageSize = 20;
const debounceMs = 300;

/** Digits and phone punctuation only: search by phone. Anything else: by name. */
const criteria = (search: string) => {
  const term = search.trim();
  if (!term) return {};

  return /^\+?[\d\s\-.()]+$/.test(term) && phoneDigitCount(term) >= 3
    ? { phone: term }
    : { fullName: term };
};

/**
 * Tenants of one Property, searched on the server as the user types. The list is never
 * loaded whole and the typed text stays in memory: it is personal data, so it never
 * enters a query key or the cache. Inactive Tenants are listed but cannot be chosen.
 */
export const TenantPicker = ({
  propertyId,
  value,
  onChange,
  label,
  error,
  disabled,
  canCreate,
  createHref,
  excludeIds = [],
  id,
}: {
  propertyId: string;
  value: string;
  onChange: (tenantId: string, tenant?: TenantSummary) => void;
  label: string;
  error?: string;
  disabled?: boolean;
  canCreate: boolean;
  createHref: string;
  /** Tenants already chosen elsewhere in the form are listed but not selectable. */
  excludeIds?: readonly string[];
  id?: string;
}) => {
  const t = useTranslate();
  const [search, setSearch] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const [items, setItems] = React.useState<readonly TenantSummary[]>([]);
  const [state, setState] = React.useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const [attempt, setAttempt] = React.useState(0);
  const [chosen, setChosen] = React.useState<TenantSummary>();

  React.useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setState('loading');
    const timer = window.setTimeout(
      () =>
        void searchTenants(
          propertyId,
          { ...criteria(search), pageSize },
          controller.signal,
        )
          .then((page) => {
            setItems(page.items);
            setState('ready');
          })
          .catch((cause: unknown) => {
            // An aborted request is a newer search, not a failure.
            if (controller.signal.aborted) return;
            if (!isApiError(cause)) throw cause;
            setState('error');
          }),
      search ? debounceMs : 0,
    );

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, search, attempt, propertyId]);

  const option = (tenant: TenantSummary) => ({
    value: tenant.id,
    label: [
      tenant.fullName,
      tenant.phone,
      tenant.status === 'inactive' ? t('contracts:tenantInactive') : null,
    ]
      .filter(Boolean)
      .join(' · '),
    keywords: [tenant.fullName, tenant.phone ?? ''],
    disabled: tenant.status !== 'active' || excludeIds.includes(tenant.id),
  });

  const options = items.map(option);
  const selected = chosen && chosen.id === value ? chosen : undefined;
  if (value && !options.some((entry) => entry.value === value))
    options.push(
      selected
        ? option(selected)
        : {
            value,
            label: t('contracts:selectedTenantNotLoaded'),
            keywords: [],
            disabled: false,
          },
    );

  return (
    <SearchableSelect
      id={id}
      mode="single"
      label={label}
      value={value || null}
      options={options}
      placeholder={t('contracts:searchForATenant')}
      helperText={t('contracts:tenantNeedsAPhoneOrEmail')}
      emptyText={t('contracts:noMatchingTenants')}
      error={error}
      disabled={disabled}
      loading={state === 'loading' && items.length === 0}
      loadError={
        state === 'error' ? t('contracts:tenantsCouldNotBeLoaded') : undefined
      }
      onRetry={() => setAttempt((current) => current + 1)}
      footerAction={
        canCreate
          ? {
              label: t('contracts:createANewTenant'),
              icon: <UserPlus aria-hidden="true" className="size-4" />,
              onSelect: () =>
                window.open(createHref, '_blank', 'noopener,noreferrer'),
            }
          : undefined
      }
      remote={{
        search,
        onSearchChange: setSearch,
        onCompositionStart: () => undefined,
        onCompositionEnd: setSearch,
        onOpenChange: (next) => {
          setOpen(next);
          if (next) setSearch('');
        },
        hasMore: false,
        loadingMore: false,
        onLoadMore: () => undefined,
      }}
      onValueChange={(next) => {
        const tenant = items.find((item) => item.id === next);
        setChosen(tenant);
        onChange(next ?? '', tenant);
      }}
    />
  );
};
