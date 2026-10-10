import { useLocation, useParams } from 'react-router';

import { getAppRoute, getBreadcrumbs } from '@/app/route-catalog';
import { PageContainer } from '@/components/layouts';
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
  const title = create
    ? 'Tạo người dùng'
    : userId
      ? 'Thông tin người dùng'
      : 'Người dùng';
  return (
    <AdministrationRoute routeId="users">
      <PageContainer breadcrumbs={getBreadcrumbs(getAppRoute('users'))}>
        <h1 className="text-page-title">{title}</h1>
        {userId && !uuidSchema.safeParse(userId).success ? (
          <EmptyState
            title="Không tìm thấy dữ liệu"
            description="Người dùng không hợp lệ hoặc không nằm trong phạm vi truy cập."
          />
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
      </PageContainer>
    </AdministrationRoute>
  );
};
export default UsersRoute;
