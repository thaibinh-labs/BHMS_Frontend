import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';

import { DataTable, StatusBadge } from '@/components/data-display';
import {
  PageShell,
  PageContent,
  ContentActionBar,
  createPageAction,
} from '@/components/layouts';
import { EmptyState } from '@/components/states';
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
  const validPage = Number.isInteger(rawPage) && rawPage > 0;
  const search = (params.get('q') ?? '').slice(0, 100);
  const input = { search, page, pageSize: 20 };
  const query = useQuery({
    queryKey: actorQueryKey(actor, 'users', input),
    queryFn: ({ signal }) => accessApi.users(null, input, signal),
    enabled: validPage,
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
    <PageShell
      title="Người dùng"
      breadcrumbs={[{ label: 'BHMS', href: '/app' }, { label: 'Người dùng' }]}
      actions={[
        createPageAction({
          id: 'create-user',
          label: 'Tạo người dùng',
          to: `/app/users/new?${new URLSearchParams({ scope: 'all', returnTo: `/app/users?${params}` })}`,
        }),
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
            title="Trang không hợp lệ"
            description="Về trang đầu để tiếp tục xem danh sách tài khoản."
          />
        )}
        {query.isFetching && !query.isPending && (
          <p role="status" className="text-metadata text-muted-foreground">
            Đang cập nhật danh sách…
          </p>
        )}
        {validPage &&
          query.data &&
          !query.isError &&
          query.data.items.length > 0 && (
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
        {validPage &&
          query.data &&
          !query.isError &&
          query.data.items.length === 0 && (
            <EmptyState
              title={
                page > 1
                  ? 'Trang không có dữ liệu'
                  : search
                    ? 'Không tìm thấy tài khoản'
                    : 'Chưa có tài khoản'
              }
              description={
                search
                  ? 'Thử từ khóa khác hoặc xóa tìm kiếm.'
                  : 'Danh sách chưa có dữ liệu trong phạm vi này.'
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
            Về trang đầu
          </Button>
        )}
      </PageContent>
    </PageShell>
  );
};
