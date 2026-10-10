import { useLocation, useParams } from 'react-router';

import { PageShell } from '@/components/layouts';
import { EmptyState } from '@/components/states';
import { UserCreate } from '@/features/users/components/user-create';
import { UserDetail } from '@/features/users/components/user-detail';
import { UserList } from '@/features/users/components/user-list';
import { uuidSchema } from '@/lib/api-contracts';
import { useSession } from '@/lib/session/session-provider';

import { AdministrationRoute } from './administration-route';

const UsersRoute = () => {
  const { userId } = useParams();
  const { actor } = useSession();
  const create = /^\/app\/users\/new\/?$/.test(useLocation().pathname);
  return (
    <AdministrationRoute routeId="users">
      {userId && !uuidSchema.safeParse(userId).success ? (
        <PageShell
          title="Không tìm thấy người dùng"
          breadcrumbs={[
            { label: 'Người dùng', href: '/app/users?scope=all' },
            { label: 'Không tìm thấy dữ liệu' },
          ]}
        >
          <EmptyState
            title="Không tìm thấy dữ liệu"
            description="Người dùng không hợp lệ hoặc không nằm trong phạm vi truy cập."
          />
        </PageShell>
      ) : (
        <div key={actor?.id}>
          {create ? (
            <UserCreate />
          ) : userId ? (
            <UserDetail id={userId} />
          ) : (
            <UserList />
          )}
        </div>
      )}
    </AdministrationRoute>
  );
};
export default UsersRoute;
