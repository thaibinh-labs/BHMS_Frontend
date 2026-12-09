import { useQuery } from '@tanstack/react-query';
import { FilterX } from 'lucide-react';
import { useSearchParams } from 'react-router';

import {
  DataTable,
  SearchField,
  StatusBadge,
  TableDetailLink,
  TablePrimaryLink,
} from '@/components/data-display';
import { PageContent, PageShell, createPageAction } from '@/components/layouts';
import { EmptyState, QueryList } from '@/components/states';
import { Button } from '@/components/ui/button';
import { usersKeys } from '@/features/users/api/users-keys';
import { useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';
import { useUrlSearch } from '@/lib/use-url-search';

import { usersApi, type UserSummary } from '../api/users';
import { userDetailHref } from '../lib/user-navigation';

import { PropertyPicker } from './property-picker';

export const UserList = () => {
  const t = useTranslate();
  const { actor } = useSession();
  const [params, setParams] = useSearchParams();

  const rawPage = Number(params.get('page') ?? 1);
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const validPage = Number.isInteger(rawPage) && rawPage > 0;
  const searchBox = useUrlSearch();
  const search = searchBox.committed;
  // `property` filters members; `propertyId` would switch the Property scope.
  const propertyId = params.get('property') ?? undefined;
  const input = { search, page, pageSize: 20, propertyId };

  const filterByProperty = (next: string) =>
    setParams((current) => {
      const params = new URLSearchParams(current);
      // One navigation keeps text typed but not yet committed.
      searchBox.applyTo(params);
      params.set('property', next);
      params.delete('page');

      return params;
    });

  const clearFilters = () =>
    setParams((current) => {
      const params = new URLSearchParams(current);
      // Recording the draft as pushed lets the search box empty itself.
      searchBox.applyTo(params);
      ['q', 'property', 'page'].forEach((key) => params.delete(key));

      return params;
    });

  const query = useQuery({
    queryKey: usersKeys.list(actor, input),
    queryFn: ({ signal }) => usersApi.list(input, signal),
    enabled: validPage,
  });

  const getUserHref = (user: UserSummary) =>
    userDetailHref(user.id, params.toString());

  const columns = [
    {
      id: 'name',
      header: t('common:users'),
      cell: (user: UserSummary) => (
        <TablePrimaryLink href={getUserHref(user)} underlineOnHover={false}>
          <div className="min-w-0 break-words">
            <p className="font-medium group-hover:underline group-focus-visible:underline">
              {user.displayName}
            </p>
            {user.isGlobalOwner && (
              <p className="text-xs text-muted-foreground">
                {t('common:systemWideOwner')}
              </p>
            )}
          </div>
        </TablePrimaryLink>
      ),
    },
    {
      id: 'status',
      header: t('common:status'),
      cell: (user: UserSummary) => (
        <StatusBadge
          label={user.isActive ? t('common:active') : t('common:inactive')}
          tone={user.isActive ? 'success' : 'secondary'}
        />
      ),
    },
  ];

  return (
    <PageShell
      title={t('common:users')}
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('common:users') },
      ]}
      actions={[
        createPageAction(
          {
            id: 'create-user',
            label: t('common:createUser'),
            to: `/app/users/new?${new URLSearchParams({ scope: 'all', returnTo: `/app/users?${params}` })}`,
          },
          t,
        ),
      ]}
    >
      <PageContent
        toolbar={
          <div
            role="group"
            aria-label={t('common:filters')}
            className="grid gap-3 sm:flex sm:flex-wrap sm:items-end"
          >
            <SearchField
              id="user-search"
              className="sm:w-72"
              label={t('common:searchAccounts')}
              value={searchBox.value}
              onChange={searchBox.onChange}
              onCompositionStart={searchBox.onCompositionStart}
              onCompositionEnd={searchBox.onCompositionEnd}
            />
            <div className="grid min-w-0 gap-2 text-body font-medium sm:w-72">
              <label htmlFor="user-property">{t('common:property')}</label>
              <PropertyPicker
                id="user-property"
                value={propertyId ?? ''}
                disabled={false}
                placeholder={t('users:allProperties')}
                onChange={filterByProperty}
              />
            </div>
            {(propertyId || searchBox.value) && (
              <Button
                type="button"
                variant="secondary"
                className="min-h-11"
                onClick={clearFilters}
              >
                <FilterX className="size-4" aria-hidden="true" />
                {t('common:clearFilters2')}
              </Button>
            )}
          </div>
        }
      >
        <QueryList
          query={query}
          items={(data) => data.items}
          invalid={
            !validPage && (
              <EmptyState
                title={t('common:invalidPage')}
                description={t(
                  'users:goToTheFirstPageToContinueBrowsingAccounts',
                )}
              />
            )
          }
          empty={
            <EmptyState
              title={
                page > 1
                  ? t('common:noDataOnThisPage')
                  : search
                    ? t('common:noMatchingAccounts')
                    : t('common:noAccountsYet')
              }
              description={
                search
                  ? t('common:tryADifferentKeywordOrClearTheSearch')
                  : t('common:noDataInThisScopeYet')
              }
            />
          }
        >
          {(items, data) => (
            <DataTable
              label={t('users:accountList')}
              data={items}
              columns={columns}
              getRowId={(user) => user.id}
              pagination={{
                page,
                pageSize: 20,
                totalRecords: data.totalCount,
                totalPages: Math.max(1, Math.ceil(data.totalCount / 20)),
              }}
              onPageChange={(next) =>
                setParams((current) => {
                  const params = new URLSearchParams(current);
                  params.set('page', String(next));

                  return params;
                })
              }
              rowActions={(user) => (
                <TableDetailLink
                  label={t('users:viewAccountValue', { v0: user.displayName })}
                  to={getUserHref(user)}
                />
              )}
            />
          )}
        </QueryList>
        {(!validPage || (query.data?.items.length === 0 && page > 1)) && (
          <Button
            action="firstPage"
            onClick={() =>
              setParams((current) => {
                const next = new URLSearchParams(current);
                next.delete('page');

                return next;
              })
            }
          >
            {t('common:goToFirstPage')}
          </Button>
        )}
      </PageContent>
    </PageShell>
  );
};
