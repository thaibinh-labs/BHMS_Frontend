import { Search, X } from 'lucide-react';
import * as React from 'react';
import { Link, useNavigate } from 'react-router';

import { EmptyState, ApiErrorState, ErrorState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { appHref } from '@/config/paths';
import { isApiError } from '@/lib/api-error';
import { businessTimeZone } from '@/lib/business-date';
import { formatDay, formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';

import type { SearchItem, SearchKind } from '../api/search-contracts';
import { useGlobalSearch } from '../hooks/use-global-search';

const groupLabel = {
  room: 'app:searchRooms',
  tenant: 'app:searchTenants',
  contract: 'app:searchContracts',
  invoice: 'app:searchInvoices',
  debt: 'app:searchDebt',
} as const satisfies Record<SearchKind, string>;

/** The detail page of a result, in the Property it belongs to. */
const hrefOf = (item: SearchItem) => {
  const context = { propertyId: item.propertyId };

  switch (item.kind) {
    case 'room':
      return appHref('room', { propertyId: item.propertyId, roomId: item.id });
    case 'tenant':
      return appHref('tenant', { tenantId: item.id }, context);
    case 'contract':
      return appHref('contract', { contractId: item.id }, context);
    case 'invoice':
    case 'debt':
      return appHref('invoice', { invoiceId: item.id }, context);
  }
};

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/** The search field of the header; `/` focuses it from anywhere that is not a text field. */
export const GlobalSearch = ({
  canSearchDocument,
}: {
  canSearchDocument: boolean;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const field = React.useRef<HTMLInputElement>(null);
  const root = React.useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const [open, setOpen] = React.useState(false);
  // Below the large breakpoint the field is hidden until the search button opens it.
  const [compact, setCompact] = React.useState(false);
  const { term, setTerm, valid, short, waiting, query } = useGlobalSearch();

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey)
        return;
      if (isTyping(event.target)) return;
      event.preventDefault();
      field.current?.focus();
    };

    window.addEventListener('keydown', onKey);

    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const close = () => {
    setOpen(false);
    setCompact(false);
  };

  const links = () =>
    Array.from(root.current?.querySelectorAll<HTMLAnchorElement>('a') ?? []);
  const showPanel = open && term.trim().length > 0;
  const data = query.data;
  const groups = data?.groups ?? [];
  const found = groups.some((group) => group.items.length > 0);
  const first = groups.flatMap((group) => group.items)[0];

  return (
    <>
      <Button
        aria-label={t('app:openSearch')}
        className="order-1 sm:order-none lg:hidden"
        size="icon"
        type="button"
        variant="tertiary"
        onClick={() => {
          setCompact(true);
          setOpen(true);
          // The field mounts visible on this render; focus it on the next frame.
          requestAnimationFrame(() => field.current?.focus());
        }}
      >
        <Search aria-hidden="true" className="size-4" />
      </Button>
      <div
        ref={root}
        className={
          compact
            ? 'fixed inset-x-0 top-0 z-overlay flex items-center gap-2 border-b bg-background p-2 lg:static lg:block lg:max-w-xs lg:flex-1 lg:border-0 lg:bg-transparent lg:p-0'
            : 'relative hidden min-w-0 max-w-xs flex-1 lg:block'
        }
        onBlur={(event) => {
          if (!root.current?.contains(event.relatedTarget)) close();
        }}
      >
        <div className="relative min-w-0 flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            ref={field}
            aria-label={t('app:search')}
            aria-keyshortcuts="/"
            autoComplete="off"
            className="pl-9"
            maxLength={100}
            placeholder={t(
              canSearchDocument
                ? 'app:searchPlaceholderDocument'
                : 'app:searchPlaceholder',
            )}
            role="searchbox"
            spellCheck={false}
            type="search"
            value={term}
            onChange={(event) => {
              setTerm(event.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                close();
                field.current?.blur();
              } else if (event.key === 'ArrowDown') {
                event.preventDefault();
                links()[0]?.focus();
              } else if (event.key === 'Enter' && first) {
                event.preventDefault();
                close();
                void navigate(hrefOf(first));
              }
            }}
          />
        </div>
        {compact && (
          <Button
            aria-label={t('common:close')}
            className="lg:hidden"
            size="icon"
            type="button"
            variant="tertiary"
            onClick={close}
          >
            <X aria-hidden="true" className="size-4" />
          </Button>
        )}
        {showPanel && (
          <div
            role="region"
            aria-label={t('app:searchResults')}
            aria-busy={waiting || query.isFetching}
            className="absolute left-0 top-full z-overlay mt-1 max-h-[70vh] w-[28rem] max-w-[90vw] space-y-3 overflow-auto rounded-card border bg-popover p-3 text-popover-foreground shadow-raised"
          >
            {short ? (
              <p role="status" className="text-body text-muted-foreground">
                {t('app:searchTooShort')}
              </p>
            ) : (waiting || query.isPending) && !data ? (
              <div
                role="status"
                aria-label={t('app:searching')}
                className="space-y-2"
              >
                <Skeleton className="h-6 w-full" />
                <Skeleton className="h-6 w-4/5" />
              </div>
            ) : query.isError && !data ? (
              isApiError(query.error) && query.error.kind === 'validation' ? (
                <p role="status" className="text-body">
                  {t('app:searchInvalid')}
                </p>
              ) : isApiError(query.error) ? (
                <ApiErrorState
                  error={query.error}
                  onRetry={() => void query.refetch()}
                />
              ) : (
                <ErrorState onRetry={() => void query.refetch()} />
              )
            ) : valid && !found ? (
              <EmptyState
                title={t('app:searchNoResults')}
                description={t('app:searchNoResultsHint')}
              />
            ) : (
              groups
                .filter((group) => group.items.length > 0)
                .map((group) => (
                  <section
                    key={group.kind}
                    aria-label={t(groupLabel[group.kind])}
                  >
                    <h2 className="px-1 pb-1 text-metadata font-medium text-muted-foreground">
                      {t(groupLabel[group.kind])}
                      {group.totalCount > group.items.length &&
                        ` · ${t('app:searchShowing', {
                          v0: group.items.length,
                          v1: group.totalCount,
                        })}`}
                    </h2>
                    <ul>
                      {group.items.map((item) => (
                        <li key={`${item.kind}-${item.id}`}>
                          <Link
                            to={hrefOf(item)}
                            onClick={close}
                            onKeyDown={(event) => {
                              if (
                                event.key !== 'ArrowDown' &&
                                event.key !== 'ArrowUp'
                              )
                                return;
                              event.preventDefault();
                              const all = links();
                              const next =
                                all.indexOf(event.currentTarget) +
                                (event.key === 'ArrowDown' ? 1 : -1);
                              if (next < 0) field.current?.focus();
                              else all[next]?.focus();
                            }}
                            className="flex min-h-touch flex-col justify-center rounded-detail px-2 py-1.5 text-body hover:bg-muted focus-visible:bg-muted"
                          >
                            <span className="font-medium">{item.title}</span>
                            <span className="text-metadata text-muted-foreground">
                              {[
                                item.propertyCode,
                                item.roomCode &&
                                  `${t('app:searchRoom')} ${item.roomCode}`,
                                item.phone,
                                item.outstanding !== null &&
                                  formatMoney(item.outstanding, language),
                                item.dueDate &&
                                  `${t('app:searchDue')} ${formatDay(item.dueDate, businessTimeZone)}`,
                                item.isOverdue && t('app:searchOverdue'),
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))
            )}
            {data && data.deniedKinds.length > 0 && found && (
              <p className="text-metadata text-muted-foreground">
                {t('app:searchDeniedKinds', {
                  v0: data.deniedKinds
                    .map((kind) => t(groupLabel[kind]))
                    .join(', '),
                })}
              </p>
            )}
          </div>
        )}
      </div>
    </>
  );
};
