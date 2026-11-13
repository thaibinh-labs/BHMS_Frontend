import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';

import {
  DataTable,
  StatusBadge,
  TableDetailLink,
  TablePrimaryLink,
} from '@/components/data-display';
import {
  ContentActionBar,
  PageContent,
  PageShell,
  createPageAction,
} from '@/components/layouts';
import { EmptyState, QueryState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { AccessUser } from '@/features/access/user-directory';
import { usersKeys } from '@/features/users/api/users-keys';
import { useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

import { usersApi } from '../api/users';
import { userDetailHref } from '../lib/user-navigation';

export const UserList = () => {
  const t = useTranslate();
  const { actor } = useSession();
  const [params, setParams] = useSearchParams();

  const rawPage = Number(params.get('page') ?? 1);
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const validPage = Number.isInteger(rawPage) && rawPage > 0;
  const search = (params.get('q') ?? '').slice(0, 100);
  const input = { search, page, pageSize: 20 };

  const query = useQuery({
    queryKey: usersKeys.list(actor, input),
    queryFn: ({ signal }) => usersApi.list(input, signal),
    enabled: validPage,
  });

  const getUserHref = (user: AccessUser) =>
    userDetailHref(user.id, params.toString());

  const columns = [
    {
      id: 'name',
      header: t('common:users'),
      cell: (user: AccessUser) => (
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
      cell: (user: AccessUser) => (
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
          <ContentActionBar
            controls={
              <label
                htmlFor="user-search"
                className="grid w-full gap-2 text-sm sm:max-w-sm"
              >
                {t('common:searchAccounts')}
                <Input
                  id="user-search"
                  type="search"
                  maxLength={100}
                  value={search}
                  onChange={(event) =>
                    setParams(
                      (current) => {
                        const next = new URLSearchParams(current);
                        next.set('q', event.target.value);
                        next.delete('page');

                        return next;
                      },
                      { replace: true },
                    )
                  }
                />
              </label>
            }
          />
        }
      >
        {validPage ? (
          <QueryState
            pending={query.isPending}
            error={query.error}
            retry={() => void query.refetch()}
          />
        ) : (
          <EmptyState
            title={t('common:invalidPage')}
            description={t('users:goToTheFirstPageToContinueBrowsingAccounts')}
          />
        )}
        {query.isFetching && !query.isPending && (
          <p role="status" className="text-metadata text-muted-foreground">
            {t('common:updatingList')}
          </p>
        )}
        {validPage &&
          query.data &&
          !query.isError &&
          query.data.items.length > 0 && (
            <DataTable
              label={t('users:accountList')}
              data={query.data.items}
              columns={columns}
              getRowId={(user) => user.id}
              pagination={{
                page,
                pageSize: 20,
                totalRecords: query.data.totalCount,
                totalPages: Math.max(1, Math.ceil(query.data.totalCount / 20)),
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
        {validPage &&
          query.data &&
          !query.isError &&
          query.data.items.length === 0 && (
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
          )}
        {(!validPage || (query.data?.items.length === 0 && page > 1)) && (
          <Button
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
