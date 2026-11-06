import { useQuery } from '@tanstack/react-query';
import { FilterX, Search } from 'lucide-react';
import * as React from 'react';
import { useSearchParams } from 'react-router';

import {
  DataTable,
  type DataTableColumn,
  StatusBadge,
  TableDetailLink,
  TablePrimaryLink,
} from '@/components/data-display';
import {
  PageContent,
  ContentActionBar,
  createPageAction,
} from '@/components/layouts';
import { QueryState, EmptyState, ForbiddenState } from '@/components/states';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTranslate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';

import { accessApi } from '../api/access';
import type { AccessRole, AccessUser } from '../api/access-contracts';
import { useAccessScope } from '../hooks/use-access-scope';
import { accessDetailHref } from '../lib/access-navigation';
import { listGlobalUsers } from '../user-directory';

import { AccessPage } from './access-page';

const createUserColumns = (
  t: Translate,
  getAccessUserHref: (row: AccessUser) => string,
): DataTableColumn<AccessUser>[] => [
  {
    id: 'identity',
    header: t('common:users'),
    cell: (user: AccessUser) => (
      <TablePrimaryLink href={getAccessUserHref(user)} underlineOnHover={false}>
        <div className="flex min-w-0 items-center gap-3">
          <Avatar aria-hidden="true">
            <AvatarFallback>
              {user.displayName
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part[0])
                .join('')
                .toLocaleUpperCase('vi-VN')}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="break-words font-medium group-hover:underline group-focus-visible:underline">
              {user.displayName}
            </p>
            {user.isGlobalOwner && (
              <p className="text-xs text-muted-foreground">
                {t('common:systemWideOwner')}
              </p>
            )}
          </div>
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

const createRoleColumns = (
  t: Translate,
  getAccessRoleHref: (row: AccessRole) => string,
): DataTableColumn<AccessRole>[] => [
  {
    id: 'name',
    header: t('common:role'),
    cell: (role: AccessRole) => (
      <TablePrimaryLink href={getAccessRoleHref(role)} underlineOnHover={false}>
        <div className="min-w-0">
          <p className="break-words font-medium group-hover:underline group-focus-visible:underline">
            {role.name}
          </p>
          <p className="text-xs text-muted-foreground">
            {role.isProtected
              ? t('access:protected')
              : role.propertyId
                ? t('access:propertyRole')
                : t('access:sharedRole')}
          </p>
        </div>
      </TablePrimaryLink>
    ),
  },
  {
    id: 'status',
    header: t('common:status'),
    cell: (role: AccessRole) => (
      <StatusBadge
        label={role.isActive ? t('common:active') : t('common:inactive')}
        tone={role.isActive ? 'success' : 'secondary'}
      />
    ),
  },
  {
    id: 'permissions',
    header: t('common:capabilities'),
    cell: (role: AccessRole) => role.capabilities.length,
  },
];

export const AccessList = () => {
  const t = useTranslate();
  const { propertyId, global, context, ready, canUsers, canRoles, keys } =
    useAccessScope();
  const [params, setParams] = useSearchParams();

  const canViewRoles = global ? canRoles : canRoles || canUsers;
  const tab =
    (params.get('tab') === 'roles' && canViewRoles) || !canUsers
      ? 'roles'
      : 'users';
  const rawPage = Number(params.get('page') ?? 1);
  const validPage = Number.isInteger(rawPage) && rawPage >= 1;
  const page = validPage ? rawPage : 1;
  const querySearch = (params.get('q') ?? '').slice(0, 100);

  const [search, setSearch] = React.useState(querySearch);

  const change = React.useCallback(
    (name: string, value: string) =>
      setParams((current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(name, value);
        else next.delete(name);
        if (name !== 'page') next.delete('page');

        return next;
      }),
    [setParams],
  );

  React.useEffect(() => setSearch(querySearch), [querySearch]);

  React.useEffect(() => {
    if (search === querySearch) return undefined;
    const timer = window.setTimeout(() => change('q', search), 250);

    return () => window.clearTimeout(timer);
  }, [change, querySearch, search]);

  const input = { search: querySearch, page, pageSize: 20 };

  const users = useQuery({
    queryKey: keys.users(input),
    queryFn: ({ signal }) =>
      global
        ? listGlobalUsers(input, signal)
        : accessApi.users(propertyId, input, signal),
    enabled: ready && canUsers && tab === 'users' && validPage,
  });
  const roles = useQuery({
    queryKey: keys.roles(),
    queryFn: ({ signal }) => accessApi.roles(propertyId, signal),
    enabled:
      ready && (global ? canRoles : canRoles || canUsers) && tab === 'roles',
  });

  const roleStatus = params.get('status') ?? 'all';

  const getAccessUserHref = (user: AccessUser) =>
    accessDetailHref(
      `/app/access/${global ? 'users' : 'members'}/${user.id}`,
      context.contextSearch,
      params.toString(),
    );

  const getAccessRoleHref = (role: AccessRole) =>
    accessDetailHref(
      `/app/access/roles/${role.id}`,
      context.contextSearch,
      params.toString(),
    );

  const visibleRoles = roles.data?.filter(
    (role) =>
      role.name
        .toLocaleLowerCase('vi-VN')
        .includes(querySearch.toLocaleLowerCase('vi-VN')) &&
      (roleStatus === 'active'
        ? role.isActive
        : roleStatus === 'inactive'
          ? !role.isActive
          : true),
  );
  const usersColumns = createUserColumns(t, getAccessUserHref);
  const rolesColumns = createRoleColumns(t, getAccessRoleHref);

  return (
    <AccessPage
      width="fluid"
      actions={
        propertyId && canRoles && tab === 'roles'
          ? [
              createPageAction(
                {
                  id: 'create-role',
                  label: t('common:createRole'),
                  to: accessDetailHref(
                    '/app/access/roles/new',
                    context.contextSearch,
                    params.toString(),
                  ),
                },
                t,
              ),
            ]
          : []
      }
    >
      {!canUsers && !canRoles ? (
        <ForbiddenState />
      ) : (
        <Tabs value={tab} onValueChange={(value) => change('tab', value)}>
          <TabsList aria-label={t('access:accessAdministration')}>
            {canUsers && (
              <TabsTrigger value="users">
                {global ? t('access:userPermissions') : t('access:members')}
              </TabsTrigger>
            )}
            {(global ? canRoles : canRoles || canUsers) && (
              <TabsTrigger value="roles">{t('common:role')}</TabsTrigger>
            )}
          </TabsList>
          <TabsContent value="users">
            <PageContent>
              <ContentActionBar
                controls={
                  <>
                    <label
                      htmlFor="access-search"
                      className="grid w-full gap-2 text-sm sm:max-w-sm"
                    >
                      {t('common:searchAccounts')}
                      <span className="relative">
                        <Search
                          aria-hidden="true"
                          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                        />
                        <Input
                          id="access-search"
                          className="pl-9"
                          maxLength={100}
                          value={search}
                          onChange={(event) => setSearch(event.target.value)}
                        />
                      </span>
                    </label>
                    {querySearch && (
                      <Button
                        variant="outline"
                        className="shrink-0"
                        onClick={() => {
                          setSearch('');
                          change('q', '');
                        }}
                      >
                        <FilterX aria-hidden="true" className="size-4" />
                        {t('common:clearFilters2')}
                      </Button>
                    )}
                  </>
                }
              />
              {validPage ? (
                <QueryState
                  pending={users.isPending}
                  error={users.error}
                  retry={() => void users.refetch()}
                />
              ) : (
                <EmptyState
                  title={t('common:invalidPage')}
                  description={t(
                    'access:returnToTheFirstPageToBrowseThisScope',
                  )}
                />
              )}
              {users.isFetching && !users.isPending && (
                <p
                  role="status"
                  className="text-metadata text-muted-foreground"
                >
                  {t('common:updatingList')}
                </p>
              )}
              {validPage &&
                users.data &&
                !users.isError &&
                users.data.items.length > 0 && (
                  <DataTable
                    label={
                      global ? t('access:userList') : t('access:memberList')
                    }
                    data={users.data.items}
                    columns={usersColumns}
                    getRowId={(user) => user.id}
                    pagination={{
                      page: users.data.page,
                      pageSize: users.data.pageSize,
                      totalRecords: users.data.totalCount,
                      totalPages: Math.max(
                        1,
                        Math.ceil(users.data.totalCount / users.data.pageSize),
                      ),
                    }}
                    onPageChange={(next) => change('page', String(next))}
                    rowActions={(user) => (
                      <TableDetailLink
                        label={t('access:viewPermissionsForValue', {
                          v0: user.displayName,
                        })}
                        to={getAccessUserHref(user)}
                      />
                    )}
                  />
                )}
              {validPage &&
                users.data &&
                !users.isError &&
                users.data.items.length === 0 && (
                  <EmptyState
                    title={
                      page > 1
                        ? t('common:noDataOnThisPage')
                        : querySearch
                          ? t('common:noMatchingAccounts')
                          : global
                            ? t('common:noAccountsYet')
                            : t('access:noMembersYet')
                    }
                    description={
                      querySearch
                        ? t('common:tryADifferentKeywordOrClearTheSearch')
                        : t('common:noDataInThisScopeYet')
                    }
                  />
                )}
              {(!validPage ||
                (!users.isError &&
                  users.data?.items.length === 0 &&
                  page > 1)) && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => change('page', '')}
                >
                  {t('common:goToFirstPage')}
                </Button>
              )}
            </PageContent>
          </TabsContent>
          <TabsContent value="roles">
            <PageContent>
              <ContentActionBar
                controls={
                  <div className="flex w-full min-w-0 max-w-xl items-end gap-3">
                    <label
                      className="grid min-w-0 flex-1 gap-2 text-sm"
                      htmlFor="role-search"
                    >
                      {t('access:searchRoles')}
                      <Input
                        id="role-search"
                        className="min-h-11"
                        maxLength={100}
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                      />
                    </label>
                    <div className="grid w-36 shrink-0 gap-2 text-sm sm:w-44">
                      <label htmlFor="role-status-filter">
                        {t('access:roleStatus')}
                      </label>
                      <Select
                        value={roleStatus}
                        onValueChange={(value) => change('status', value)}
                      >
                        <SelectTrigger
                          id="role-status-filter"
                          className="min-h-11"
                          aria-label={t('access:roleStatus')}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">{t('common:all')}</SelectItem>
                          <SelectItem value="active">
                            {t('common:active')}
                          </SelectItem>
                          <SelectItem value="inactive">
                            {t('common:inactive')}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                }
              />
              <QueryState
                pending={roles.isPending}
                error={roles.error}
                retry={() => void roles.refetch()}
              />
              {roles.data &&
                !roles.isError &&
                (visibleRoles?.length ? (
                  <DataTable
                    label={t('access:roleList')}
                    data={visibleRoles}
                    columns={rolesColumns}
                    getRowId={(role) => role.id}
                    rowActions={(role) => (
                      <TableDetailLink
                        label={t('access:viewRoleValue', { v0: role.name })}
                        to={getAccessRoleHref(role)}
                      />
                    )}
                  />
                ) : (
                  <EmptyState
                    title={t('access:noMatchingRoles')}
                    description={t('access:tryADifferentKeywordOrStatus')}
                  />
                ))}
            </PageContent>
          </TabsContent>
        </Tabs>
      )}
    </AccessPage>
  );
};
