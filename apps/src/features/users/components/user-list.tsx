import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';

import { DataTable, StatusBadge } from '@/components/data-display';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { accessApi } from '@/features/access/api/access';
import { QueryState } from '@/features/access/components/access-common';
import type { AccessUser } from '@/lib/api-contracts';
import { actorQueryKey } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { userDetailHref } from '../lib/user-navigation';

export const UserList = () => {
  const { actor } = useSession();
  const [params, setParams] = useSearchParams();
  const rawPage = Number(params.get('page') ?? 1);
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const search = (params.get('q') ?? '').slice(0, 100);
  const input = { search, page, pageSize: 20 };
  const query = useQuery({
    queryKey: actorQueryKey(actor, 'users', input),
    queryFn: ({ signal }) => accessApi.users(null, input, signal),
  });
  const columns = [
    {
      id: 'name',
      header: 'Người dùng',
      cell: (user: AccessUser) => (
        <div className="min-w-0 break-words">
          <p className="font-medium">{user.displayName}</p>
          {user.isGlobalOwner && (
            <p className="text-xs text-muted-foreground">Owner toàn hệ thống</p>
          )}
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
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label
          htmlFor="user-search"
          className="grid w-full gap-2 text-sm sm:max-w-sm"
        >
          Tìm tài khoản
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
        <Button asChild>
          <Link
            to={`/app/users/new?${new URLSearchParams({ scope: 'all', returnTo: `/app/users?${params}` })}`}
          >
            Tạo người dùng
          </Link>
        </Button>
      </div>
      <QueryState
        pending={query.isPending}
        error={query.error}
        retry={() => void query.refetch()}
      />
      {query.data && !query.isError && (
        <DataTable
          label="Danh sách tài khoản"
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
            <Button asChild variant="link">
              <Link
                aria-label={`Xem tài khoản ${user.displayName}`}
                to={userDetailHref(user.id, params.toString())}
              >
                Xem tài khoản
              </Link>
            </Button>
          )}
        />
      )}
      {query.data?.items.length === 0 && page > 1 && (
        <Button onClick={() => setParams({ scope: 'all', q: search })}>
          Về trang đầu
        </Button>
      )}
    </div>
  );
};
