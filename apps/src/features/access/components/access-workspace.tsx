import { useLocation } from 'react-router';

import { ApiErrorState, EmptyState, LoadingState } from '@/components/states';

import { AccessFrame, MissingRecord, useAccessScope } from './access-common';
import { AccessList } from './access-list';
import { MemberEditor } from './member-editor';
import { RoleEditor } from './role-editor';
import { UserEditor } from './user-editor';

export const AccessWorkspace = () => {
  const { pathname } = useLocation();
  const { context } = useAccessScope();
  if (context.error)
    return (
      <AccessFrame title="Người dùng và phân quyền">
        <ApiErrorState error={context.error} />
      </AccessFrame>
    );
  if (context.status === 'empty')
    return (
      <AccessFrame title="Người dùng và phân quyền">
        <EmptyState title="Chưa có khu trọ được phân quyền" />
      </AccessFrame>
    );
  if (context.status === 'loading')
    return (
      <AccessFrame title="Người dùng và phân quyền">
        <LoadingState />
      </AccessFrame>
    );
  if (/\/access\/users\/[^/]+\/?$/.test(pathname)) return <UserEditor />;
  if (/\/access\/members\/[^/]+\/?$/.test(pathname)) return <MemberEditor />;
  if (/\/access\/roles\/[^/]+\/?$/.test(pathname)) return <RoleEditor />;
  if (/\/access\/?$/.test(pathname)) return <AccessList />;
  return (
    <AccessFrame title="Người dùng và phân quyền">
      <MissingRecord />
    </AccessFrame>
  );
};
