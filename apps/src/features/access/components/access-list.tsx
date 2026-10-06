import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';

import { DataTable, StatusBadge } from '@/components/data-display';
import { EmptyState, ForbiddenState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { AccessRole, AccessUser } from '@/lib/api-contracts';

import { accessApi } from '../api/access';

import { AccessFrame, QueryState, useAccessScope } from './access-common';

export const AccessList = () => {
  const { propertyId, global, context, ready, canUsers, canRoles, key } =
    useAccessScope();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'roles' || !canUsers ? 'roles' : 'users';
  const rawPage = Number(params.get('page') ?? 1);
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
  const search = params.get('q') ?? '';
  const input = { search, page, pageSize: 20 };
  const users = useQuery({
    queryKey: key('users', input),
    queryFn: ({ signal }) => accessApi.users(propertyId, input, signal),
    enabled: ready && canUsers && tab === 'users',
  });
  const roles = useQuery({
    queryKey: key('roles'),
    queryFn: ({ signal }) => accessApi.roles(propertyId, signal),
    enabled:
      ready && (global ? canRoles : canRoles || canUsers) && tab === 'roles',
  });
  const change = (name: string, value: string) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value) next.set(name, value);
      else next.delete(name);
      if (name !== 'page') next.delete('page');
      return next;
    });
  const usersColumns = [
    {
      id: 'identity',
      header: 'Người dùng',
      cell: (user: AccessUser) => (
        <div>
          <p className="font-medium">{user.displayName}</p>
          <p className="text-xs text-muted-foreground">
            {user.isGlobalOwner ? 'Owner toàn hệ thống' : 'Thành viên'}
          </p>
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Trạng thái',
      cell: (user: AccessUser) => (
        <StatusBadge
          label={user.isActive ? 'Hoạt động' : 'Ngưng hoạt động'}
          tone={user.isActive ? 'success' : 'secondary'}
        />
      ),
    },
  ];
  const rolesColumns = [
    {
      id: 'name',
      header: 'Vai trò',
      cell: (role: AccessRole) => (
        <div>
          <p className="font-medium">{role.name}</p>
          <p className="text-xs text-muted-foreground">
            {role.isProtected
              ? 'Được bảo vệ'
              : role.propertyId
                ? 'Vai trò khu trọ'
                : 'Vai trò dùng chung'}
          </p>
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Trạng thái',
      cell: (role: AccessRole) => (
        <StatusBadge
          label={role.isActive ? 'Hoạt động' : 'Ngưng hoạt động'}
          tone={role.isActive ? 'success' : 'secondary'}
        />
      ),
    },
    {
      id: 'permissions',
      header: 'Quyền',
      cell: (role: AccessRole) => role.capabilities.length,
    },
  ];
  return (
    <AccessFrame title="Người dùng và phân quyền">
      {!canUsers && !canRoles ? (
        <ForbiddenState />
      ) : (
        <Tabs value={tab} onValueChange={(value) => change('tab', value)}>
          <TabsList aria-label="Quản trị quyền">
            {canUsers && (
              <TabsTrigger value="users">
                {global ? 'Người dùng' : 'Thành viên'}
              </TabsTrigger>
            )}
            {(global ? canRoles : canRoles || canUsers) && (
              <TabsTrigger value="roles">Vai trò</TabsTrigger>
            )}
          </TabsList>
          <TabsContent value="users" className="space-y-4">
            <div className="flex flex-wrap items-end gap-3">
              <label htmlFor="access-search" className="grid gap-1 text-sm">
                Tìm tài khoản
                <Input
                  id="access-search"
                  maxLength={100}
                  value={search}
                  onChange={(event) => change('q', event.target.value)}
                />
              </label>
              <Button variant="outline" onClick={() => change('q', '')}>
                Xóa bộ lọc
              </Button>
            </div>
            <QueryState
              pending={users.isPending}
              error={users.error}
              retry={() => void users.refetch()}
            />
            {users.data && (
              <DataTable
                label={global ? 'Danh sách người dùng' : 'Danh sách thành viên'}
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
                  <Button asChild variant="outline" size="sm">
                    <Link
                      aria-label={`Xem quyền của ${user.displayName}`}
                      to={`/app/access/${global ? 'users' : 'members'}/${user.id}${context.contextSearch}`}
                    >
                      Xem quyền
                    </Link>
                  </Button>
                )}
              />
            )}
          </TabsContent>
          <TabsContent value="roles" className="space-y-4">
            {propertyId && canRoles && (
              <Button asChild>
                <Link to={`/app/access/roles/new${context.contextSearch}`}>
                  Tạo vai trò khu trọ
                </Link>
              </Button>
            )}
            <QueryState
              pending={roles.isPending}
              error={roles.error}
              retry={() => void roles.refetch()}
            />
            {roles.data &&
              (roles.data.length ? (
                <DataTable
                  label="Danh sách vai trò"
                  data={roles.data}
                  columns={rolesColumns}
                  getRowId={(role) => role.id}
                  rowActions={(role) => (
                    <Button asChild variant="outline" size="sm">
                      <Link
                        aria-label={`Xem vai trò ${role.name}`}
                        to={`/app/access/roles/${role.id}${context.contextSearch}`}
                      >
                        Xem vai trò
                      </Link>
                    </Button>
                  )}
                />
              ) : (
                <EmptyState />
              ))}
          </TabsContent>
        </Tabs>
      )}
    </AccessFrame>
  );
};
