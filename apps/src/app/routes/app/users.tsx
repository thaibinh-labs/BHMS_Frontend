import { useLocation, useParams } from 'react-router';

import { getAppRoute, getBreadcrumbs } from '@/app/route-catalog';
import { PageContainer } from '@/components/layouts';
import { EmptyState, UnavailableState } from '@/components/states';
import { uuidSchema } from '@/lib/api-contracts';

import { AdministrationRoute } from './administration-route';

const UsersRoute = () => {
  const { userId } = useParams();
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
          <UnavailableState
            title="Quản lý người dùng đang được hoàn thiện"
            description="Chức năng quản lý tài khoản sẽ được mở khi hoàn thiện quy trình người dùng."
          />
        )}
      </PageContainer>
    </AdministrationRoute>
  );
};
export default UsersRoute;
